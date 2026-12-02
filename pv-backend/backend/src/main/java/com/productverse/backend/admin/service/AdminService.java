package com.productverse.backend.admin.service;

import com.productverse.backend.admin.dto.AdminUserDto;
import com.productverse.backend.admin.dto.UpdateUserStatusRequest;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.order.dto.OrderDto;
import com.productverse.backend.order.enums.OrderStatus;
import com.productverse.backend.order.repository.OrderRepository;
import com.productverse.backend.order.service.OrderService;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.AccountStatus;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final OrderService orderService;
    private final PasswordEncoder passwordEncoder;

    public AdminService(
            UserRepository userRepository,
            OrderRepository orderRepository,
            OrderService orderService,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.orderService = orderService;
        this.passwordEncoder = passwordEncoder;
    }

    // ── User management ──────────────────────────────────────────────────────

    public PageResponse<AdminUserDto> getAllUsers(Pageable pageable) {
        Page<AdminUserDto> page = userRepository.findAll(pageable).map(this::toAdminUserDto);
        return PageResponse.of(page);
    }

    public AdminUserDto getUserById(Long userId) {
        return toAdminUserDto(userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId)));
    }

    @Transactional
    public AdminUserDto updateUserStatus(Long userId, UpdateUserStatusRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        AccountStatus newStatus;
        try {
            newStatus = AccountStatus.valueOf(req.status().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("Invalid account status: " + req.status());
        }

        user.setStatus(newStatus);
        return toAdminUserDto(userRepository.save(user));
    }

    /**
     * Bootstrap an admin account. Can only be called when no admin exists yet,
     * or via a secure internal process. Never exposed publicly.
     */
    @Transactional
    public AdminUserDto createAdminUser(String email, String displayName, String password) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException("User with email " + email + " already exists");
        }
        User admin = User.builder()
                .email(email.toLowerCase())
                .passwordHash(passwordEncoder.encode(password))
                .displayName(displayName)
                .role(UserRole.ADMIN)
                .status(AccountStatus.ACTIVE)
                .build();
        return toAdminUserDto(userRepository.save(admin));
    }

    // ── Order management ─────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public PageResponse<OrderDto> getAllOrders(String status, Pageable pageable) {
        Page<OrderDto> page;
        if (status != null) {
            OrderStatus os = OrderStatus.valueOf(status.toUpperCase());
            page = orderRepository.findByStatusOrderByCreatedAtDesc(os, pageable)
                    .map(orderService::toDto);
        } else {
            page = orderRepository.findAll(pageable).map(orderService::toDto);
        }
        return PageResponse.of(page);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private AdminUserDto toAdminUserDto(User u) {
        return new AdminUserDto(
                u.getId(), u.getEmail(), u.getUsername(), u.getDisplayName(),
                u.getAvatarUrl(), u.getRole().name(), u.getStatus().name(),
                u.getCreatedAt(), u.getUpdatedAt()
        );
    }
}
