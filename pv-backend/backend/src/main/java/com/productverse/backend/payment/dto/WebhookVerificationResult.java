package com.productverse.backend.payment.dto;

public record WebhookVerificationResult(
        boolean valid,
        String eventType,       // e.g. "payment.captured", "charge.succeeded"
        String providerOrderId, // provider's order/session reference
        String providerPaymentId,
        String eventId          // used for idempotency
) {}
