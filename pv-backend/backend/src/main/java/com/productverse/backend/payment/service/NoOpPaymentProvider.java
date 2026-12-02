package com.productverse.backend.payment.service;

import com.productverse.backend.common.exception.ServiceUnavailableException;
import com.productverse.backend.payment.dto.CreatePaymentResponse;
import com.productverse.backend.payment.dto.WebhookVerificationResult;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/**
 * Fallback provider used when app.payment.provider=none (default).
 * All operations throw ServiceUnavailableException so no payments are silently
 * simulated or auto-approved.
 */
@Service
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "none", matchIfMissing = true)
public class NoOpPaymentProvider implements PaymentProvider {

    @Override
    public String getProviderName() {
        return "NONE";
    }

    @Override
    public CreatePaymentResponse createPayment(Long internalOrderId, String orderNumber,
                                               BigDecimal amount, String currency) {
        throw new ServiceUnavailableException(
                "Payment processing is not configured. "
                + "Set app.payment.provider (razorpay or stripe) and supply the required credentials.");
    }

    @Override
    public WebhookVerificationResult verifyWebhook(byte[] payload, String signature) {
        throw new ServiceUnavailableException("Payment webhook handler is not configured.");
    }
}
