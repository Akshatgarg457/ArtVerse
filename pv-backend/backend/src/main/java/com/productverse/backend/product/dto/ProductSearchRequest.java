package com.productverse.backend.product.dto;

import java.math.BigDecimal;

public record ProductSearchRequest(
        String search,
        Long categoryId,
        Long brandId,
        BigDecimal minPrice,
        BigDecimal maxPrice
) {}
