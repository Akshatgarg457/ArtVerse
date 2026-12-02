package com.productverse.backend.admin.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record AdminPaymentDto(
        Long id,
        Long orderId,
        String orderNumber,
        String provider,
        String providerReference,
        String providerPaymentId,
        String status,
        BigDecimal amount,
        String currency,
        String failureReason,
        Instant createdAt,
        Instant updatedAt
) {}
