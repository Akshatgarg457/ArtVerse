package com.productverse.backend.order.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderDto(
        Long id,
        String orderNumber,
        Long userId,
        String status,
        List<OrderItemDto> items,
        BigDecimal subtotal,
        BigDecimal shippingCharge,
        BigDecimal taxAmount,
        BigDecimal discountAmount,
        BigDecimal totalAmount,
        String currency,
        String shippingName,
        String shippingAddressLine1,
        String shippingAddressLine2,
        String shippingCity,
        String shippingState,
        String shippingPincode,
        String shippingCountry,
        String shippingPhone,
        String notes,
        String cancellationReason,
        Instant createdAt,
        Instant updatedAt
) {}
