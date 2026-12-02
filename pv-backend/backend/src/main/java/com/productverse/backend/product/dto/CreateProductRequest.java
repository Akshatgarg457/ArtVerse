package com.productverse.backend.product.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record CreateProductRequest(
        @NotBlank(message = "Product name is required")
        @Size(max = 255)
        String name,

        @NotBlank(message = "SKU is required")
        @Size(max = 100)
        String sku,

        @Size(max = 5000)
        String description,

        @Size(max = 255)
        String slug,

        @NotNull(message = "Base price is required")
        @DecimalMin(value = "0.01", message = "Price must be greater than 0")
        @Digits(integer = 10, fraction = 2)
        BigDecimal basePrice,

        @Size(max = 10)
        String currency,

        Long categoryId,

        @Size(max = 500)
        String thumbnailUrl,

        List<String> supportedFits,
        List<String> supportedColors,
        List<String> supportedSleeveTypes,

        boolean customizable
) {}
