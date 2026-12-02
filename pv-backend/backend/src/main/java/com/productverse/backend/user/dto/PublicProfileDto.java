package com.productverse.backend.user.dto;

import java.time.Instant;

public record PublicProfileDto(
        Long id,
        String displayName,
        String avatarUrl,
        String profileDescription,
        String role,
        Instant createdAt
) {}
