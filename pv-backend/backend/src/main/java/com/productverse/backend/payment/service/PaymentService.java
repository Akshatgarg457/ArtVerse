package com.productverse.backend.payment.service;

import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.order.entity.Order;
import com.productverse.backend.order.enums.OrderStatus;
import com.productverse.backend.order.repository.OrderRepository;
import com.productverse.backend.payment.dto.CreatePaymentResponse;
import com.productverse.backend.payment.dto.WebhookVerificationResult;
import com.productverse.backend.payment.entity.Payment;
import com.productverse.backend.payment.enums.PaymentStatus;
import com.productverse.backend.payment.repository.PaymentRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentProvider paymentProvider;
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final UserService userService;

    public PaymentService(
            PaymentProvider paymentProvider,
            PaymentRepository paymentRepository,
            OrderRepository orderRepository,
            UserService userService
    ) {
        this.paymentProvider = paymentProvider;
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.userService = userService;
    }

    @Transactional
    public CreatePaymentResponse initiatePayment(String userEmail, Long orderId) {
        User user = userService.findByEmailOrThrow(userEmail);
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        // Ownership check
        if (!order.getUser().getId().equals(user.getId())
                && user.getRole() != UserRole.ADMIN) {
            throw new ResourceNotFoundException("Order", orderId);
        }

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BusinessException("INVALID_ORDER_STATE",
                    "Payment can only be initiated for PENDING orders");
        }

        // Check if a successful payment already exists (prevent double-charge)
        List<Payment> existing = paymentRepository.findByOrderIdAndStatus(orderId, PaymentStatus.PAID);
        if (!existing.isEmpty()) {
            throw new BusinessException("ALREADY_PAID", "This order has already been paid");
        }

        // Delegate to provider (throws ServiceUnavailableException if unconfigured)
        CreatePaymentResponse providerResponse = paymentProvider.createPayment(
                order.getId(),
                order.getOrderNumber(),
                order.getTotalAmount(),
                order.getCurrency()
        );

        // Persist payment record
        Payment payment = Payment.builder()
                .order(order)
                .provider(paymentProvider.getProviderName())
                .providerReference(providerResponse.providerReference())
                .providerCheckoutUrl(providerResponse.checkoutUrl())
                .status(PaymentStatus.CREATED)
                .amount(order.getTotalAmount())
                .currency(order.getCurrency())
                .build();

        payment = paymentRepository.save(payment);

        return new CreatePaymentResponse(
                payment.getId(),
                providerResponse.provider(),
                providerResponse.providerReference(),
                providerResponse.checkoutUrl(),
                providerResponse.amount(),
                providerResponse.currency(),
                payment.getStatus().name()
        );
    }

    /**
     * Handle inbound webhook from provider.
     * Idempotent — duplicate events with the same eventId are ignored.
     * Signature is verified by the PaymentProvider implementation.
     */
    @Transactional
    public void handleWebhook(byte[] payload, String signature) {
        WebhookVerificationResult result = paymentProvider.verifyWebhook(payload, signature);

        if (!result.valid()) {
            log.warn("Received invalid webhook signature — ignoring");
            return;
        }

        // Idempotency check
        if (result.eventId() != null
                && paymentRepository.existsByWebhookEventId(result.eventId())) {
            log.info("Duplicate webhook event {} — skipping", result.eventId());
            return;
        }

        // Locate the payment by provider order reference
        Payment payment = paymentRepository
                .findByProviderReference(result.providerOrderId())
                .orElse(null);

        if (payment == null) {
            log.warn("Webhook for unknown provider reference: {}", result.providerOrderId());
            return;
        }

        payment.setWebhookEventId(result.eventId());
        payment.setProviderPaymentId(result.providerPaymentId());

        switch (result.eventType()) {
            case "payment.captured", "charge.succeeded", "payment_intent.succeeded" -> {
                payment.setStatus(PaymentStatus.PAID);
                Order order = payment.getOrder();
                if (order.getStatus() == OrderStatus.PENDING) {
                    order.setStatus(OrderStatus.CONFIRMED);
                    orderRepository.save(order);
                }
                log.info("Payment confirmed for order {}", order.getOrderNumber());
            }
            case "payment.failed", "charge.failed", "payment_intent.payment_failed" -> {
                payment.setStatus(PaymentStatus.FAILED);
                log.warn("Payment failed for order {}", payment.getOrder().getOrderNumber());
            }
            case "refund.created", "charge.refunded" -> {
                payment.setStatus(PaymentStatus.REFUNDED);
                Order order = payment.getOrder();
                if (order.getStatus().canTransitionTo(OrderStatus.REFUNDED)) {
                    order.setStatus(OrderStatus.REFUNDED);
                    orderRepository.save(order);
                }
            }
            default -> log.debug("Unhandled webhook event type: {}", result.eventType());
        }

        paymentRepository.save(payment);
    }
}
