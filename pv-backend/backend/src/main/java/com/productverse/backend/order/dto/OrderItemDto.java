package com.productverse.backend.order.dto;

import java.math.BigDecimal;

public record OrderItemDto(
        Long id,
        Long productId,
        String productName,
        String productSku,
        Long variantId,
        String variantSku,
        String size,
        String color,
        String fit,
        String sleeveType,
        Long designId,
        String designName,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal lineTotal,
        String thumbnailUrl
) {}
