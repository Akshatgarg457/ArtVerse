package com.productverse.backend.design.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateDesignRequest(
        @NotBlank(message = "Design name is required")
        @Size(max = 255)
        String name,

        @Size(max = 1000)
        String description,

        Long productId,
        Long variantId,

        @Size(max = 50) String selectedColor,
        @Size(max = 50) String selectedSize,
        @Size(max = 50) String selectedFit,
        @Size(max = 50) String selectedSleeveType,

        // Max 100KB each — validated in service
        String frontArtworkJson,
        String backArtworkJson,
        String editorStateJson,

        @Size(max = 500) String frontPreviewUrl,
        @Size(max = 500) String backPreviewUrl
) {}
