package com.productverse.backend.design.dto;

import java.time.Instant;

public record DesignDto(
        Long id,
        Long ownerId,
        String ownerDisplayName,
        String name,
        String description,
        Long productId,
        String productName,
        Long variantId,
        String selectedColor,
        String selectedSize,
        String selectedFit,
        String selectedSleeveType,
        String frontArtworkJson,
        String backArtworkJson,
        String editorStateJson,
        String frontPreviewUrl,
        String backPreviewUrl,
        String status,
        Long originalDesignId,
        Long remixCount,
        Instant createdAt,
        Instant updatedAt
) {}
