package com.productverse.backend.admin.dto;

import java.time.Instant;

public record AdminReviewDto(
        Long id,
        Long productId,
        String productName,
        String customerName,
        int rating,
        String title,
        String body,
        String brandReply,
        Instant createdAt
) {}
