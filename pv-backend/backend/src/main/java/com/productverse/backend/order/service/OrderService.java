package com.productverse.backend.order.service;

import com.productverse.backend.cart.entity.Cart;
import com.productverse.backend.cart.entity.CartItem;
import com.productverse.backend.design.service.DesignProductMatch;
import com.productverse.backend.cart.repository.CartRepository;
import com.productverse.backend.cart.service.CartService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.order.dto.*;
import com.productverse.backend.order.entity.Order;
import com.productverse.backend.order.entity.OrderItem;
import com.productverse.backend.order.enums.OrderStatus;
import com.productverse.backend.order.repository.OrderRepository;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.product.entity.ProductVariant;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.repository.ProductVariantRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class OrderService {

    // Flat shipping threshold: free above 999 INR, else 99 INR
    private static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("999.00");
    private static final BigDecimal SHIPPING_CHARGE = new BigDecimal("99.00");
    // No tax configured by default — set via properties if needed
    private static final BigDecimal TAX_RATE = BigDecimal.ZERO;

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final CartService cartService;
    private final ProductVariantRepository variantRepository;
    private final UserService userService;
    private final NotificationService notificationService;

    public OrderService(
            OrderRepository orderRepository,
            CartRepository cartRepository,
            CartService cartService,
            ProductVariantRepository variantRepository,
            UserService userService,
            NotificationService notificationService
    ) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.cartService = cartService;
        this.variantRepository = variantRepository;
        this.userService = userService;
        this.notificationService = notificationService;
    }

    @Transactional
    public OrderDto checkout(String userEmail, CheckoutRequest req) {
        User user = userService.findByEmailOrThrow(userEmail);
        Cart cart = cartRepository.findByUserIdWithItems(user.getId())
                .orElseThrow(() -> new BusinessException("EMPTY_CART", "Your cart is empty"));

        if (cart.getItems().isEmpty()) {
            throw new BusinessException("EMPTY_CART", "Your cart is empty");
        }

        // ── Revalidate every item and deduct stock atomically ──────────────
        List<OrderItem> orderItems = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        List<String> unavailable = new ArrayList<>();

        for (CartItem cartItem : cart.getItems()) {
            if (!DesignProductMatch.matches(cartItem.getDesign(), cartItem.getProduct())) {
                unavailable.add("Design '" + cartItem.getDesign().getName()
                        + "' does not match " + cartItem.getProduct().getName());
                continue;
            }
            ProductVariant variant = variantRepository
                    .findById(cartItem.getVariant().getId())
                    .orElse(null);

            if (variant == null || !variant.isAvailable()
                    || variant.getProduct().getStatus() != ProductStatus.PUBLISHED) {
                unavailable.add(cartItem.getProduct().getName()
                        + " (" + cartItem.getVariant().getSku() + ") is no longer available");
                continue;
            }
            if (variant.getStockQuantity() < cartItem.getQuantity()) {
                unavailable.add(cartItem.getProduct().getName()
                        + ": only " + variant.getStockQuantity() + " units left");
                continue;
            }

            // Server-side price — never trust cart's stored unit price
            BigDecimal unitPrice = variant.getPriceOverride() != null
                    ? variant.getPriceOverride()
                    : cartItem.getProduct().getBasePrice();

            BigDecimal lineTotal = unitPrice.multiply(
                    BigDecimal.valueOf(cartItem.getQuantity()));
            subtotal = subtotal.add(lineTotal);

            // Deduct stock
            variant.setStockQuantity(variant.getStockQuantity() - cartItem.getQuantity());
            if (variant.getStockQuantity() == 0) {
                variant.setAvailable(false);
            }
            variantRepository.save(variant);

            OrderItem oi = OrderItem.builder()
                    .productId(cartItem.getProduct().getId())
                    .productName(cartItem.getProduct().getName())
                    .productSku(cartItem.getProduct().getSku())
                    .brandId(variant.getProduct().getBrand() != null
                            ? variant.getProduct().getBrand().getId() : null)
                    .variantId(variant.getId())
                    .variantSku(variant.getSku())
                    .size(variant.getSize())
                    .color(variant.getColor())
                    .fit(variant.getFit())
                    .sleeveType(variant.getSleeveType())
                    .designId(cartItem.getDesign() != null ? cartItem.getDesign().getId() : null)
                    .designName(cartItem.getDesign() != null ? cartItem.getDesign().getName() : null)
                    .quantity(cartItem.getQuantity())
                    .unitPrice(unitPrice)
                    .lineTotal(lineTotal)
                    .thumbnailUrl(cartItem.getProduct().getThumbnailUrl())
                    .build();
            orderItems.add(oi);
        }

        if (!unavailable.isEmpty() && orderItems.isEmpty()) {
            throw new BusinessException("ALL_ITEMS_UNAVAILABLE",
                    "None of the cart items are available: " + String.join("; ", unavailable));
        }
        if (!unavailable.isEmpty()) {
            throw new BusinessException("SOME_ITEMS_UNAVAILABLE",
                    "Some items are unavailable and must be removed from cart: "
                            + String.join("; ", unavailable));
        }

        // ── Calculate server-side totals ────────────────────────────────────
        BigDecimal shipping = subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0
                ? BigDecimal.ZERO : SHIPPING_CHARGE;
        BigDecimal tax = subtotal.multiply(TAX_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(shipping).add(tax);

        // ── Build order ─────────────────────────────────────────────────────
        Order order = Order.builder()
                .orderNumber(generateOrderNumber())
                .user(user)
                .status(OrderStatus.PENDING)
                .subtotal(subtotal)
                .shippingCharge(shipping)
                .taxAmount(tax)
                .discountAmount(BigDecimal.ZERO)
                .totalAmount(total)
                .currency("INR")
                .shippingName(req.shippingName())
                .shippingAddressLine1(req.shippingAddressLine1())
                .shippingAddressLine2(req.shippingAddressLine2())
                .shippingCity(req.shippingCity())
                .shippingState(req.shippingState())
                .shippingPincode(req.shippingPincode())
                .shippingCountry(req.shippingCountry())
                .shippingPhone(req.shippingPhone())
                .notes(req.notes())
                .build();

        order = orderRepository.save(order);
        for (OrderItem oi : orderItems) {
            oi.setOrder(order);
        }
        order.getItems().addAll(orderItems);
        order = orderRepository.save(order);

        Set<Long> brandUserIds = new LinkedHashSet<>();
        for (OrderItem item : order.getItems()) {
            if (item.getBrandId() != null) {
                brandUserIds.add(item.getBrandId());
            }
        }
        for (Long brandUserId : brandUserIds) {
            notificationService.notifyUser(brandUserId, "ORDER_UPDATE",
                    "New order received",
                    "Order " + order.getOrderNumber() + " includes your products.",
                    "/brand?tab=orders");
        }
        notificationService.notifyAdmins("NEW_ORDER",
                "New order placed",
                "Order " + order.getOrderNumber() + " was placed for "
                        + order.getTotalAmount() + " " + order.getCurrency() + ".",
                "/admin?tab=orders");

        // Clear cart after successful order creation
        cart.getItems().clear();
        cartRepository.save(cart);

        return toDto(order);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDto> getMyOrders(String userEmail, Pageable pageable) {
        User user = userService.findByEmailOrThrow(userEmail);
        Page<OrderDto> page = orderRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId(), pageable)
                .map(this::toDto);
        return PageResponse.of(page);
    }

    public OrderDto getOrderById(String userEmail, Long orderId) {
        User user = userService.findByEmailOrThrow(userEmail);
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        // Non-admins can only view their own orders
        if (user.getRole() != UserRole.ADMIN
                && !order.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Order", orderId);
        }
        return toDto(order);
    }

    @Transactional
    public OrderDto cancelOrder(String userEmail, Long orderId, String reason) {
        User user = userService.findByEmailOrThrow(userEmail);
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        boolean isAdmin = user.getRole() == UserRole.ADMIN;
        boolean isOwner = order.getUser().getId().equals(user.getId());
        if (!isAdmin && !isOwner) {
            throw new ResourceNotFoundException("Order", orderId);
        }

        if (!order.getStatus().canTransitionTo(OrderStatus.CANCELLED)) {
            throw new BusinessException("INVALID_TRANSITION",
                    "Order in status " + order.getStatus() + " cannot be cancelled");
        }

        // Restore stock on cancellation
        for (OrderItem item : order.getItems()) {
            variantRepository.findById(item.getVariantId()).ifPresent(v -> {
                v.setStockQuantity(v.getStockQuantity() + item.getQuantity());
                v.setAvailable(true);
                variantRepository.save(v);
            });
        }

        order.setStatus(OrderStatus.CANCELLED);
        order.setCancellationReason(reason);
        return toDto(orderRepository.save(order));
    }

    // Admin: update order status
    @Transactional
    public OrderDto updateStatus(Long orderId, UpdateOrderStatusRequest req) {
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        OrderStatus newStatus;
        try {
            newStatus = OrderStatus.valueOf(req.status().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("Invalid order status: " + req.status());
        }

        if (!order.getStatus().canTransitionTo(newStatus)) {
            throw new BusinessException("INVALID_TRANSITION",
                    "Cannot transition from " + order.getStatus() + " to " + newStatus);
        }

        order.setStatus(newStatus);
        if (newStatus == OrderStatus.CANCELLED && req.reason() != null) {
            order.setCancellationReason(req.reason());
        }
        return toDto(orderRepository.save(order));
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private String generateOrderNumber() {
        String candidate;
        do {
            candidate = "PV-" + Instant.now().toEpochMilli()
                    + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        } while (orderRepository.existsByOrderNumber(candidate));
        return candidate;
    }

    public OrderDto toDto(Order o) {
        List<OrderItemDto> items = o.getItems() == null ? List.of() :
                o.getItems().stream().map(this::toItemDto).toList();
        return new OrderDto(
                o.getId(), o.getOrderNumber(), o.getUser().getId(),
                o.getStatus().name(), items,
                o.getSubtotal(), o.getShippingCharge(), o.getTaxAmount(),
                o.getDiscountAmount(), o.getTotalAmount(), o.getCurrency(),
                o.getShippingName(), o.getShippingAddressLine1(), o.getShippingAddressLine2(),
                o.getShippingCity(), o.getShippingState(), o.getShippingPincode(),
                o.getShippingCountry(), o.getShippingPhone(),
                o.getNotes(), o.getCancellationReason(),
                o.getCreatedAt(), o.getUpdatedAt()
        );
    }

    private OrderItemDto toItemDto(OrderItem i) {
        return new OrderItemDto(
                i.getId(), i.getProductId(), i.getProductName(), i.getProductSku(),
                i.getVariantId(), i.getVariantSku(), i.getSize(), i.getColor(),
                i.getFit(), i.getSleeveType(), i.getDesignId(), i.getDesignName(),
                i.getQuantity(), i.getUnitPrice(), i.getLineTotal(), i.getThumbnailUrl()
        );
    }
}
