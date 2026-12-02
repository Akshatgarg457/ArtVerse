package com.productverse.backend.product.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateVariantRequest(
        @NotBlank(message = "Variant SKU is required")
        @Size(max = 100)
        String sku,

        @Size(max = 50)
        String size,

        @Size(max = 50)
        String color,

        @Size(max = 50)
        String fit,

        @Size(max = 50)
        String sleeveType,

        @DecimalMin(value = "0.01")
        @Digits(integer = 10, fraction = 2)
        BigDecimal priceOverride,

        @Min(0)
        int stockQuantity,

        @Size(max = 500)
        String imageUrl
) {}
