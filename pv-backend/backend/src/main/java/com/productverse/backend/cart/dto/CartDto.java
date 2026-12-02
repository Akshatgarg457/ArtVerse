package com.productverse.backend.cart.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record CartDto(
        Long cartId,
        List<CartItemDto> items,
        BigDecimal subtotal,
        int totalItems,
        List<String> unavailableWarnings,
        Instant updatedAt
) {}
