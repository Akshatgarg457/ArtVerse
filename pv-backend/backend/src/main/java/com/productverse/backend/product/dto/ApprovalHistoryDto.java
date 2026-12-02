package com.productverse.backend.product.dto;

import java.time.Instant;

public record ApprovalHistoryDto(
        Long id,
        Long productId,
        String action,
        String fromStatus,
        String toStatus,
        String reason,
        Long actorId,
        Instant createdAt
) {}
