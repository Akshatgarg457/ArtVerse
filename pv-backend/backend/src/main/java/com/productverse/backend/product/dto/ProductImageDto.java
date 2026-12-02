package com.productverse.backend.product.dto;

public record ProductImageDto(
        Long id,
        String imageUrl,
        String altText,
        Integer displayOrder,
        boolean primary
) {}
