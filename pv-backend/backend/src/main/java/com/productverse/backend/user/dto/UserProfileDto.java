package com.productverse.backend.user.dto;

import java.time.Instant;

public record UserProfileDto(
        Long id,
        String email,
        String username,
        String displayName,
        String avatarUrl,
        String profileDescription,
        String role,
        String status,
        Instant createdAt
) {}
