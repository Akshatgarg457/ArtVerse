package com.productverse.backend.brand.dto;

import java.math.BigDecimal;

public record InventoryItemDto(
        Long variantId,
        Long productId,
        String productName,
        String productStatus,
        String sku,
        String size,
        String color,
        String fit,
        int stockQuantity,
        boolean available,
        long soldQuantity,
        boolean lowStock
) {}
