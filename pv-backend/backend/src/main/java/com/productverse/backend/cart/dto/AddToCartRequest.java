package com.productverse.backend.cart.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record AddToCartRequest(
        @NotNull(message = "Variant ID is required")
        Long variantId,

        // Optional: attach a saved design to this item
        Long designId,

        @Min(value = 1, message = "Quantity must be at least 1")
        int quantity
) {}
