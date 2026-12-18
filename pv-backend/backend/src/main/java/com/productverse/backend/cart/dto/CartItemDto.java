package com.productverse.backend.cart.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record CartItemDto(
        Long itemId,
        Long productId,
        String productName,
        String productThumbnailUrl,
        Long variantId,
        String variantSku,
        String size,
        String color,
        String fit,
        Long designId,
        Long designProductId,
        String designName,
        String designStyle,
        String designColor,
        String designPreviewUrl,
        String designPreviewSide,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal lineTotal,
        boolean available,
        int stockRemaining,
        Instant addedAt
) {}
