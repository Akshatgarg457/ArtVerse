package com.productverse.backend.product.dto;

import java.math.BigDecimal;

public record ProductVariantDto(
        Long id,
        String sku,
        String size,
        String color,
        String fit,
        String sleeveType,
        BigDecimal priceOverride,
        BigDecimal effectivePrice,
        int stockQuantity,
        boolean available,
        String imageUrl
) {}
