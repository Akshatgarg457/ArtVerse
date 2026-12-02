package com.productverse.backend.brand.dto;

import java.time.Instant;

public record BrandStatusHistoryDto(
        Long id,
        String fromStatus,
        String toStatus,
        String reason,
        Long actorId,
        Instant createdAt
) {}
