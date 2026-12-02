package com.productverse.backend.brand.service;

import com.productverse.backend.audit.service.AuditService;
import com.productverse.backend.auth.dto.AuthResponse;
import com.productverse.backend.auth.service.AuthService;
import com.productverse.backend.brand.dto.*;
import com.productverse.backend.brand.entity.BrandProfile;
import com.productverse.backend.brand.entity.BrandStatusHistory;
import com.productverse.backend.brand.enums.BrandStatus;
import com.productverse.backend.brand.repository.BrandProfileRepository;
import com.productverse.backend.brand.repository.BrandStatusHistoryRepository;
import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ConflictException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.repository.UserRepository;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;

@Service
public class BrandService {

    private final UserRepository userRepository;
    private final BrandProfileRepository brandRepository;
    private final BrandStatusHistoryRepository historyRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final UserService userService;

    public BrandService(UserRepository userRepository,
                        BrandProfileRepository brandRepository,
                        BrandStatusHistoryRepository historyRepository,
                        PasswordEncoder passwordEncoder,
                        AuthService authService,
                        NotificationService notificationService,
                        AuditService auditService,
                        UserService userService) {
        this.userRepository = userRepository;
        this.brandRepository = brandRepository;
        this.historyRepository = historyRepository;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.userService = userService;
    }

    // ── Public registration ──────────────────────────────────────────────────

    @Transactional
    public AuthResponse register(RegisterBrandRequest req) {
        String email = req.businessEmail().trim().toLowerCase();
        if (!req.password().equals(req.confirmPassword())) {
            throw new BusinessException("PASSWORDS_MISMATCH", "Password and confirmation do not match");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this business email already exists");
        }
        if (userRepository.existsByUsernameIgnoreCase(req.username().trim())) {
            throw new ConflictException("This username is already taken");
        }
        if (brandRepository.existsByBrandNameIgnoreCase(req.brandName().trim())) {
            throw new ConflictException("This brand name is already registered");
        }

        User user = userRepository.save(User.builder()
                .email(email)
                .username(req.username().trim())
                .passwordHash(passwordEncoder.encode(req.password()))
                .securityQuestion(req.securityQuestion().trim())
                .securityAnswerHash(passwordEncoder.encode(
                        req.securityAnswer().trim().toLowerCase(java.util.Locale.ROOT)))
                .displayName(req.brandName().trim())
                .role(UserRole.BRAND)
                .status(AccountStatus.PENDING_VERIFICATION)
                .build());

        BrandProfile profile = brandRepository.save(BrandProfile.builder()
                .user(user)
                .brandName(req.brandName().trim())
                .ownerName(req.ownerName().trim())
                .businessEmail(email)
                .contactNumber(trimToNull(req.contactNumber()))
                .description(trimToNull(req.description()))
                .logoUrl(trimToNull(req.logoUrl()))
                .websiteUrl(trimToNull(req.websiteUrl()))
                .businessAddress(req.businessAddress().trim())
                .businessRegistrationInfo(trimToNull(req.businessRegistrationInfo()))
                .brandCategory(req.brandCategory().trim())
                .status(BrandStatus.PENDING)
                .submittedAt(Instant.now())
                .build());

        historyRepository.save(BrandStatusHistory.builder()
                .brandProfileId(profile.getId())
                .fromStatus(null)
                .toStatus(BrandStatus.PENDING.name())
                .reason("Brand application submitted")
                .actorId(user.getId())
                .build());

        notifyAdminsApplication(profile);
        auditService.record(user.getId(), email, "BRAND_APPLICATION_SUBMITTED",
                "BRAND", profile.getId(), "Brand " + profile.getBrandName() + " applied for approval");

        return authService.issueSession(user);
    }

    // ── Brand self-service ───────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public BrandProfileDto getMyProfile(String email) {
        return toDto(findProfileOrThrow(email));
    }

    @Transactional
    public BrandProfileDto updateMyProfile(String email, UpdateBrandProfileRequest req) {
        BrandProfile profile = findProfileOrThrow(email);
        boolean sensitiveChange = false;

        if (req.brandName() != null && !req.brandName().isBlank()
                && !req.brandName().trim().equals(profile.getBrandName())) {
            if (brandRepository.existsByBrandNameIgnoreCase(req.brandName().trim())) {
                throw new ConflictException("This brand name is already registered");
            }
            profile.setBrandName(req.brandName().trim());
            profile.getUser().setDisplayName(req.brandName().trim());
            sensitiveChange = true;
        }
        if (req.ownerName() != null && !req.ownerName().isBlank()
                && !req.ownerName().trim().equals(profile.getOwnerName())) {
            profile.setOwnerName(req.ownerName().trim());
            sensitiveChange = true;
        }
        if (req.businessRegistrationInfo() != null
                && !Objects.equals(trimToNull(req.businessRegistrationInfo()), profile.getBusinessRegistrationInfo())) {
            profile.setBusinessRegistrationInfo(trimToNull(req.businessRegistrationInfo()));
            sensitiveChange = true;
        }

        applyOptional(req.contactNumber(), profile::setContactNumber);
        applyOptional(req.description(), profile::setDescription);
        applyOptional(req.logoUrl(), profile::setLogoUrl);
        applyOptional(req.coverImageUrl(), profile::setCoverImageUrl);
        applyOptional(req.websiteUrl(), profile::setWebsiteUrl);
        applyOptional(req.businessAddress(), profile::setBusinessAddress);
        applyOptional(req.brandCategory(), profile::setBrandCategory);
        applyOptional(req.socialLinks(), profile::setSocialLinks);

        if (sensitiveChange && profile.getStatus() == BrandStatus.APPROVED) {
            profile.setStatus(BrandStatus.PENDING);
            profile.setSubmittedAt(Instant.now());
            profile.setReviewedAt(null);
            profile.setReviewedById(null);
            profile.setRejectionReason(null);
            addHistory(profile, BrandStatus.APPROVED, BrandStatus.PENDING,
                    "Sensitive profile change requires re-approval", profile.getUser().getId());
            notifyAdminsReapplication(profile);
        }

        auditService.record(profile.getUser().getId(), email, "BRAND_PROFILE_UPDATED",
                "BRAND", profile.getId(), "Brand profile updated");

        return toDto(brandRepository.save(profile));
    }

    @Transactional
    public BrandProfileDto resubmitApplication(String email) {
        BrandProfile profile = findProfileOrThrow(email);
        if (profile.getStatus() != BrandStatus.REJECTED && profile.getStatus() != BrandStatus.DRAFT) {
            throw new BusinessException("INVALID_BRAND_STATUS",
                    "Only rejected or draft applications can be resubmitted");
        }
        BrandStatus from = profile.getStatus();
        profile.setStatus(BrandStatus.PENDING);
        profile.setRejectionReason(null);
        profile.setSubmittedAt(Instant.now());
        addHistory(profile, from, BrandStatus.PENDING, "Application resubmitted", profile.getUser().getId());
        notifyAdminsApplication(profile);
        auditService.record(profile.getUser().getId(), email, "BRAND_APPLICATION_RESUBMITTED",
                "BRAND", profile.getId(), "Brand application resubmitted");
        return toDto(brandRepository.save(profile));
    }

    // ── Admin management ─────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public PageResponse<BrandProfileDto> list(BrandStatus status, String search, Pageable pageable) {
        Page<BrandProfileDto> page = brandRepository.search(status, trimToNull(search), pageable)
                .map(this::toDto);
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public BrandProfileDto getById(Long id) {
        return toDto(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public java.util.List<BrandStatusHistoryDto> history(Long id) {
        findOrThrow(id);
        return historyRepository.findByBrandProfileIdOrderByCreatedAtDesc(id).stream()
                .map(h -> new BrandStatusHistoryDto(h.getId(), h.getFromStatus(), h.getToStatus(),
                        h.getReason(), h.getActorId(), h.getCreatedAt()))
                .toList();
    }

    @Transactional
    public BrandProfileDto approve(String adminEmail, Long id) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        BrandProfile profile = findOrThrow(id);
        BrandStatus from = profile.getStatus();
        if (from == BrandStatus.APPROVED) {
            throw new BusinessException("ALREADY_APPROVED", "Brand is already approved");
        }

        profile.setStatus(BrandStatus.APPROVED);
        profile.setRejectionReason(null);
        profile.setReviewedAt(Instant.now());
        profile.setReviewedById(admin.getId());
        profile.getUser().setStatus(AccountStatus.ACTIVE);
        userRepository.save(profile.getUser());

        addHistory(profile, from, BrandStatus.APPROVED, "Application approved", admin.getId());
        BrandProfile saved = brandRepository.save(profile);

        notificationService.notifyUser(profile.getUser().getId(), "BRAND_APPROVED",
                "Brand application approved",
                "Congratulations! " + profile.getBrandName() + " is now approved. You can start adding products.",
                "/brand");
        auditService.record(admin.getId(), adminEmail, "BRAND_APPROVED", "BRAND", id,
                "Approved brand " + profile.getBrandName());
        return toDto(saved);
    }

    @Transactional
    public BrandProfileDto reject(String adminEmail, Long id, String reason) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        BrandProfile profile = findOrThrow(id);
        BrandStatus from = profile.getStatus();

        profile.setStatus(BrandStatus.REJECTED);
        profile.setRejectionReason(reason);
        profile.setReviewedAt(Instant.now());
        profile.setReviewedById(admin.getId());
        addHistory(profile, from, BrandStatus.REJECTED, reason, admin.getId());
        BrandProfile saved = brandRepository.save(profile);

        notificationService.notifyUser(profile.getUser().getId(), "BRAND_REJECTED",
                "Brand application rejected",
                "Your application was rejected: " + reason + ". You can correct the details and resubmit.",
                "/brand");
        auditService.record(admin.getId(), adminEmail, "BRAND_REJECTED", "BRAND", id,
                "Rejected brand " + profile.getBrandName() + ": " + reason);
        return toDto(saved);
    }

    @Transactional
    public BrandProfileDto suspend(String adminEmail, Long id, String reason) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        BrandProfile profile = findOrThrow(id);
        BrandStatus from = profile.getStatus();
        if (from != BrandStatus.APPROVED) {
            throw new BusinessException("INVALID_BRAND_STATUS", "Only approved brands can be suspended");
        }

        profile.setStatus(BrandStatus.SUSPENDED);
        profile.setRejectionReason(reason);
        profile.setReviewedAt(Instant.now());
        profile.setReviewedById(admin.getId());
        profile.getUser().setStatus(AccountStatus.SUSPENDED);
        userRepository.save(profile.getUser());

        addHistory(profile, from, BrandStatus.SUSPENDED, reason, admin.getId());
        BrandProfile saved = brandRepository.save(profile);

        notificationService.notifyUser(profile.getUser().getId(), "BRAND_SUSPENDED",
                "Brand account suspended",
                "Your brand has been suspended: " + reason,
                "/brand");
        auditService.record(admin.getId(), adminEmail, "BRAND_SUSPENDED", "BRAND", id,
                "Suspended brand " + profile.getBrandName() + ": " + reason);
        return toDto(saved);
    }

    @Transactional
    public BrandProfileDto reactivate(String adminEmail, Long id) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        BrandProfile profile = findOrThrow(id);
        BrandStatus from = profile.getStatus();
        if (from != BrandStatus.SUSPENDED) {
            throw new BusinessException("INVALID_BRAND_STATUS", "Only suspended brands can be reactivated");
        }

        profile.setStatus(BrandStatus.APPROVED);
        profile.setRejectionReason(null);
        profile.setReviewedAt(Instant.now());
        profile.setReviewedById(admin.getId());
        profile.getUser().setStatus(AccountStatus.ACTIVE);
        userRepository.save(profile.getUser());

        addHistory(profile, from, BrandStatus.APPROVED, "Brand reactivated", admin.getId());
        BrandProfile saved = brandRepository.save(profile);

        notificationService.notifyUser(profile.getUser().getId(), "BRAND_REACTIVATED",
                "Brand account reactivated",
                "Your brand account is active again.",
                "/brand");
        auditService.record(admin.getId(), adminEmail, "BRAND_REACTIVATED", "BRAND", id,
                "Reactivated brand " + profile.getBrandName());
        return toDto(saved);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    public NotificationPreferencesDto getNotificationPreferences(String email) {
        User user = userService.findByEmailOrThrow(email);
        return new NotificationPreferencesDto(user.isNotifyOrderUpdates(),
                user.isNotifyReviewUpdates(), user.isNotifyAccountUpdates());
    }

    @Transactional
    public NotificationPreferencesDto updateNotificationPreferences(String email,
                                                                    NotificationPreferencesDto req) {
        User user = userService.findByEmailOrThrow(email);
        user.setNotifyOrderUpdates(req.orderUpdates());
        user.setNotifyReviewUpdates(req.reviewUpdates());
        user.setNotifyAccountUpdates(req.accountUpdates());
        userRepository.save(user);
        auditService.record(user.getId(), email, "NOTIFICATION_PREFERENCES_UPDATED",
                "USER", user.getId(), "Notification preferences updated");
        return new NotificationPreferencesDto(user.isNotifyOrderUpdates(),
                user.isNotifyReviewUpdates(), user.isNotifyAccountUpdates());
    }

    public BrandProfile findProfileOrThrow(String email) {
        User user = userService.findByEmailOrThrow(email);
        return brandRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Brand profile for " + email));
    }

    public BrandProfile requireApprovedBrand(String email) {
        User user = userService.findByEmailOrThrow(email);
        if (user.getRole() != UserRole.BRAND) {
            throw new AccessDeniedException("Only brand accounts can perform this action");
        }
        BrandProfile profile = brandRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AccessDeniedException("Brand profile not found"));
        if (profile.getStatus() != BrandStatus.APPROVED) {
            throw new AccessDeniedException("Your brand must be approved before you can manage products");
        }
        if (user.getStatus() != AccountStatus.ACTIVE) {
            throw new AccessDeniedException("Your brand account is not active");
        }
        return profile;
    }

    public BrandProfile findOrThrow(Long id) {
        return brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Brand", id));
    }

    public BrandProfileDto toDto(BrandProfile b) {
        return new BrandProfileDto(
                b.getId(), b.getUser().getId(), b.getBrandName(), b.getOwnerName(),
                b.getBusinessEmail(), b.getContactNumber(), b.getDescription(),
                b.getLogoUrl(), b.getCoverImageUrl(), b.getWebsiteUrl(), b.getBusinessAddress(),
                b.getBusinessRegistrationInfo(), b.getBrandCategory(), b.getSocialLinks(),
                b.getStatus().name(), b.getRejectionReason(), b.getUser().getStatus().name(),
                b.getSubmittedAt(), b.getReviewedAt(), b.getCreatedAt()
        );
    }

    private void addHistory(BrandProfile profile, BrandStatus from, BrandStatus to,
                            String reason, Long actorId) {
        historyRepository.save(BrandStatusHistory.builder()
                .brandProfileId(profile.getId())
                .fromStatus(from != null ? from.name() : null)
                .toStatus(to.name())
                .reason(reason)
                .actorId(actorId)
                .build());
    }

    private void notifyAdminsApplication(BrandProfile profile) {
        notificationService.notifyAdmins("BRAND_APPLICATION",
                "New brand application",
                profile.getBrandName() + " submitted a brand application for review.",
                "/admin?tab=brand-applications");
    }

    private void notifyAdminsReapplication(BrandProfile profile) {
        notificationService.notifyAdmins("BRAND_REAPPLICATION",
                "Brand profile changed",
                profile.getBrandName() + " changed sensitive details and needs re-approval.",
                "/admin?tab=brand-applications");
    }

    private void applyOptional(String value, java.util.function.Consumer<String> setter) {
        if (value != null) {
            setter.accept(trimToNull(value));
        }
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
