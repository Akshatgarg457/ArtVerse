package com.productverse.backend.payment.service;

import com.productverse.backend.payment.dto.CreatePaymentResponse;
import com.productverse.backend.payment.dto.WebhookVerificationResult;

import java.math.BigDecimal;

/**
 * Abstraction for payment provider integrations.
 * Implement this interface for Razorpay, Stripe, etc.
 * The active implementation is selected based on app.payment.provider.
 */
public interface PaymentProvider {

    String getProviderName();

    /**
     * Create a payment order / checkout session with the provider.
     *
     * @param internalOrderId  ProductVerse order ID
     * @param orderNumber      Human-readable order number
     * @param amount           Total amount (in base currency units)
     * @param currency         Currency code (e.g. INR, USD)
     * @return provider response with reference ID and checkout URL
     */
    CreatePaymentResponse createPayment(Long internalOrderId, String orderNumber,
                                       BigDecimal amount, String currency);

    /**
     * Verify a webhook event from the provider.
     * Must validate the signature — NEVER trust raw client-submitted data.
     *
     * @param payload   Raw request body bytes
     * @param signature Signature header value from the provider
     * @return verification result containing event type and reference IDs
     */
    WebhookVerificationResult verifyWebhook(byte[] payload, String signature);
}
