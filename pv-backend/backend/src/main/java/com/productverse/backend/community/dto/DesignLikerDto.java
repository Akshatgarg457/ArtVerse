package com.productverse.backend.community.dto;

import java.time.Instant;

public record DesignLikerDto(
        Long userId,
        String displayName,
        String avatarUrl,
        Instant likedAt
) {}
