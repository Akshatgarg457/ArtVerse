package com.productverse.backend.auth.service;

import com.productverse.backend.auth.dto.*;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ConflictException;
import com.productverse.backend.security.jwt.JwtProperties;
import com.productverse.backend.security.jwt.JwtService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Map;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JwtProperties jwtProperties;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            JwtProperties jwtProperties,
            AuthenticationManager authenticationManager,
            UserDetailsService userDetailsService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.jwtProperties = jwtProperties;
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        String username = request.username().trim();
        if (!request.password().equals(request.confirmPassword())) {
            throw new BusinessException("PASSWORDS_MISMATCH", "Password and confirmation do not match");
        }
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("This username is already taken");
        }

        // Customer self-registration only. BRAND accounts must apply through the
        // brand registration flow, ADMIN accounts are provisioned by the platform.
        UserRole role = UserRole.CUSTOMER;
        if (request.role() != null) {
            try {
                UserRole requested = UserRole.valueOf(request.role().toUpperCase());
                if (requested == UserRole.ADMIN) {
                    throw new BusinessException("FORBIDDEN_ROLE",
                            "Administrator accounts cannot be self-registered");
                }
                if (requested == UserRole.BRAND) {
                    throw new BusinessException("FORBIDDEN_ROLE",
                            "Brand accounts must apply through the brand registration form");
                }
            } catch (IllegalArgumentException e) {
                throw new BusinessException("Invalid role: " + request.role());
            }
        }

        User user = User.builder()
                .email(normalizedEmail)
                .username(username)
                .passwordHash(passwordEncoder.encode(request.password()))
                .securityQuestion(request.securityQuestion().trim())
                .securityAnswerHash(passwordEncoder.encode(normalizeAnswer(request.securityAnswer())))
                .displayName(request.displayName().trim())
                .role(role)
                .status(AccountStatus.ACTIVE) // auto-activate; add email verification flow later
                .build();

        userRepository.save(user);

        UserDetails userDetails = userDetailsService.loadUserByUsername(normalizedEmail);
        String token = jwtService.generateToken(userDetails,
                Map.of("role", user.getRole().name(), "userId", user.getId()));

        return buildAuthResponse(token, user);
    }

    public AuthResponse login(LoginRequest request) {
        User user = findByIdentifierOrThrow(request.identifier());

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getEmail(), request.password())
        );

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails,
                Map.of("role", user.getRole().name(), "userId", user.getId()));

        return buildAuthResponse(token, user);
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessException("User not found"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("WRONG_PASSWORD", "Current password is incorrect");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    public String securityQuestion(String identifier) {
        User user = findByIdentifierOrThrow(identifier);
        if (user.getSecurityQuestion() == null || user.getSecurityQuestion().isBlank()) {
            throw new BusinessException("NO_SECURITY_QUESTION",
                    "No security question is set for this account. Sign in and add one from your profile.");
        }
        return user.getSecurityQuestion();
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new BusinessException("PASSWORDS_MISMATCH", "Password and confirmation do not match");
        }

        User user = findByIdentifierOrThrow(request.identifier());
        if (user.getSecurityAnswerHash() == null) {
            throw new BusinessException("NO_SECURITY_QUESTION",
                    "No security question is set for this account.");
        }
        if (!passwordEncoder.matches(normalizeAnswer(request.answer()), user.getSecurityAnswerHash())) {
            throw new BusinessException("WRONG_SECURITY_ANSWER", "Security answer is incorrect");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public void updateSecurityQuestion(String email, UpdateSecurityQuestionRequest request) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessException("User not found"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("WRONG_PASSWORD", "Current password is incorrect");
        }

        user.setSecurityQuestion(request.question().trim());
        user.setSecurityAnswerHash(passwordEncoder.encode(normalizeAnswer(request.answer())));
        userRepository.save(user);
    }

    private User findByIdentifierOrThrow(String identifier) {
        String value = identifier == null ? "" : identifier.trim();
        if (value.isEmpty()) {
            throw new BusinessException("INVALID_CREDENTIALS", "Invalid email/username or password");
        }
        return userRepository.findByEmailIgnoreCase(value)
                .or(() -> userRepository.findByUsernameIgnoreCase(value))
                .orElseThrow(() -> new BusinessException("INVALID_CREDENTIALS",
                        "Invalid email/username or password"));
    }

    private String normalizeAnswer(String answer) {
        return answer == null ? "" : answer.trim().toLowerCase(Locale.ROOT);
    }

    /**
     * Issues a fresh JWT session for an already-authenticated user.
     * Used by flows that create accounts outside /auth/register (e.g. brand applications).
     */
    public AuthResponse issueSession(User user) {
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails,
                Map.of("role", user.getRole().name(), "userId", user.getId()));
        return buildAuthResponse(token, user);
    }

    private AuthResponse buildAuthResponse(String token, User user) {
        return new AuthResponse(
                token,
                "Bearer",
                jwtProperties.getExpirationMs() / 1000,
                new AuthResponse.UserInfo(
                        user.getId(),
                        user.getEmail(),
                        user.getUsername(),
                        user.getDisplayName(),
                        user.getRole().name(),
                        user.getStatus().name()
                )
        );
    }
}
