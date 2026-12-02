package com.productverse.backend.payment.dto;

import java.math.BigDecimal;

public record CreatePaymentResponse(
        Long paymentId,
        String provider,
        String providerReference,
        String checkoutUrl,
        BigDecimal amount,
        String currency,
        String status
) {}
