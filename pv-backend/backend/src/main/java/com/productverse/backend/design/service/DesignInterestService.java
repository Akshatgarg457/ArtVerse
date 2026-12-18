package com.productverse.backend.design.service;

import com.productverse.backend.brand.enums.BrandStatus;
import com.productverse.backend.brand.repository.BrandProfileRepository;
import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.design.dto.CreateDesignInterestRequest;
import com.productverse.backend.design.dto.DesignInterestDto;
import com.productverse.backend.design.dto.ProposeLicenseTermsRequest;
import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.entity.DesignInterest;
import com.productverse.backend.design.enums.DesignStatus;
import com.productverse.backend.design.repository.DesignInterestRepository;
import com.productverse.backend.design.repository.DesignRepository;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DesignInterestService {
    private final DesignInterestRepository interests;
    private final DesignRepository designs;
    private final BrandProfileRepository brands;
    private final UserService users;
    private final NotificationService notifications;

    public DesignInterestService(DesignInterestRepository interests, DesignRepository designs,
                                 BrandProfileRepository brands, UserService users,
                                 NotificationService notifications) {
        this.interests = interests;
        this.designs = designs;
        this.brands = brands;
        this.users = users;
        this.notifications = notifications;
    }

    @Transactional
    public DesignInterestDto expressInterest(String email, Long designId, CreateDesignInterestRequest request) {
        User brand = users.findByEmailOrThrow(email);
        if (brand.getRole() != UserRole.BRAND || brands.findByUserId(brand.getId())
                .filter(profile -> profile.getStatus() == BrandStatus.APPROVED).isEmpty()) {
            throw new AccessDeniedException("An approved brand account is required");
        }
        Design design = designs.findById(designId)
                .filter(item -> item.getStatus() == DesignStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published design", designId));
        if (design.getOwner().getId().equals(brand.getId())) {
            throw new BusinessException("You cannot request your own design");
        }
        var existing = interests.findByDesignIdAndBrandId(designId, brand.getId());
        if (existing.isPresent()) return toDto(existing.get());

        DesignInterest interest = new DesignInterest();
        interest.setDesign(design);
        interest.setBrand(brand);
        interest.setMessage(request.message().trim());
        interest = interests.save(interest);
        notifications.notifyUser(design.getOwner().getId(), "DESIGN_INTEREST",
                "A brand is interested in your design", brand.getDisplayName() + " asked about " + design.getName(),
                "/designs");
        return toDto(interest);
    }

    @Transactional(readOnly = true)
    public List<DesignInterestDto> forOwner(String email) {
        User owner = users.findByEmailOrThrow(email);
        return interests.findByDesignOwnerIdOrderByCreatedAtDesc(owner.getId()).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<DesignInterestDto> forBrand(String email) {
        User brand = users.findByEmailOrThrow(email);
        if (brand.getRole() != UserRole.BRAND) throw new AccessDeniedException("Brand account required");
        return interests.findByBrandIdOrderByCreatedAtDesc(brand.getId()).stream().map(this::toDto).toList();
    }

    @Transactional
    public DesignInterestDto proposeTerms(String email, Long interestId, ProposeLicenseTermsRequest request) {
        User owner = users.findByEmailOrThrow(email);
        DesignInterest interest = ownedInterest(owner, interestId);
        if (interest.getStatus() == DesignInterest.Status.DECLINED)
            throw new BusinessException("This request was declined");
        interest.setLicenseType(request.licenseType());
        interest.setAskingPrice(request.askingPrice());
        interest.setStatus(DesignInterest.Status.TERMS_PROPOSED);
        interest = interests.save(interest);
        notifications.notifyUser(interest.getBrand().getId(), "DESIGN_INTEREST",
                "Creator proposed licensing terms", "Review the terms for " + interest.getDesign().getName(),
                "/brand?tab=community");
        return toDto(interest);
    }

    @Transactional
    public DesignInterestDto decline(String email, Long interestId) {
        User owner = users.findByEmailOrThrow(email);
        DesignInterest interest = ownedInterest(owner, interestId);
        interest.setStatus(DesignInterest.Status.DECLINED);
        interest = interests.save(interest);
        notifications.notifyUser(interest.getBrand().getId(), "DESIGN_INTEREST",
                "Design request declined", "The creator declined your request for " + interest.getDesign().getName(),
                "/brand?tab=community");
        return toDto(interest);
    }

    private DesignInterest ownedInterest(User owner, Long interestId) {
        return interests.findById(interestId)
                .filter(interest -> interest.getDesign().getOwner().getId().equals(owner.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Design interest", interestId));
    }

    private DesignInterestDto toDto(DesignInterest interest) {
        User brand = interest.getBrand();
        String brandName = brands.findByUserId(brand.getId())
                .map(profile -> profile.getBrandName()).orElse(brand.getDisplayName());
        return new DesignInterestDto(interest.getId(), interest.getDesign().getId(),
                interest.getDesign().getName(), brand.getId(), brandName, interest.getMessage(),
                interest.getStatus().name(),
                interest.getLicenseType() == null ? null : interest.getLicenseType().name(),
                interest.getAskingPrice(), interest.getCreatedAt(), interest.getUpdatedAt());
    }
}
