package com.productverse.backend.payment.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.payment.dto.CreatePaymentResponse;
import com.productverse.backend.payment.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/payments")
@Tag(name = "Payments", description = "Payment initiation and webhook handling")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/orders/{orderId}/initiate")
    @Operation(summary = "Initiate payment for a pending order")
    public ResponseEntity<ApiResponse<CreatePaymentResponse>> initiatePayment(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long orderId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(paymentService.initiatePayment(user.getUsername(), orderId)));
    }

    /**
     * Webhook endpoint — authenticated by provider signature, not JWT.
     * Must remain publicly accessible (no JWT filter).
     * Signature validation happens inside PaymentService.handleWebhook().
     */
    @PostMapping("/webhooks/razorpay")
    @Operation(summary = "Razorpay webhook (signature-verified)")
    public ResponseEntity<Void> razorpayWebhook(
            @RequestBody byte[] payload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        paymentService.handleWebhook(payload, signature);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/webhooks/stripe")
    @Operation(summary = "Stripe webhook (signature-verified)")
    public ResponseEntity<Void> stripeWebhook(
            @RequestBody byte[] payload,
            @RequestHeader(value = "Stripe-Signature", required = false) String signature) {
        paymentService.handleWebhook(payload, signature);
        return ResponseEntity.ok().build();
    }
}
