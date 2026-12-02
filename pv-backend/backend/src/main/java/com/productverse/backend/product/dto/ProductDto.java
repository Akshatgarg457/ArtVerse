package com.productverse.backend.product.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record ProductDto(
        Long id,
        String name,
        String sku,
        String description,
        String slug,
        BigDecimal basePrice,
        String currency,
        String status,
        Long categoryId,
        String categoryName,
        Long brandId,
        String brandName,
        String thumbnailUrl,
        List<String> supportedFits,
        List<String> supportedColors,
        List<String> supportedSleeveTypes,
        boolean customizable,
        List<ProductVariantDto> variants,
        List<ProductImageDto> images,
        Double averageRating,
        Long reviewCount,
        String rejectionReason,
        Instant submittedAt,
        Instant reviewedAt,
        Instant createdAt
) {}
