package com.productverse.backend.admin.dto;

import java.time.Instant;

public record AdminUserDto(
        Long id,
        String email,
        String username,
        String displayName,
        String avatarUrl,
        String role,
        String status,
        Instant createdAt,
        Instant updatedAt
) {}
