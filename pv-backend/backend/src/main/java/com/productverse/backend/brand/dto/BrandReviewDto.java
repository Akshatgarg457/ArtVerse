package com.productverse.backend.brand.dto;

import java.time.Instant;

public record BrandReviewDto(
        Long id,
        Long productId,
        String productName,
        String customerName,
        int rating,
        String title,
        String body,
        String brandReply,
        Instant brandRepliedAt,
        Instant createdAt
) {}
