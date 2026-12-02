package com.productverse.backend.community.dto;

import java.time.Instant;

public record FeedItemDto(
        Long designId,
        String designName,
        String designDescription,
        Long ownerId,
        String ownerDisplayName,
        String ownerAvatarUrl,
        Long productId,
        String productName,
        String frontPreviewUrl,
        String backPreviewUrl,
        long likeCount,
        long commentCount,
        long remixCount,
        Long originalDesignId,
        Instant createdAt
) {}
