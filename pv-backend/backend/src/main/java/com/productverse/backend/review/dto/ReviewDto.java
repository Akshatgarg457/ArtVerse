package com.productverse.backend.review.dto;

import java.time.Instant;

public record ReviewDto(
        Long id,
        Long productId,
        Long userId,
        String userDisplayName,
        String userAvatarUrl,
        int rating,
        String title,
        String body,
        boolean verified,
        Instant createdAt,
        Instant updatedAt
) {}
