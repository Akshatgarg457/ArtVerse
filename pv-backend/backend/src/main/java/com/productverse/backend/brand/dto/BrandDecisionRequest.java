package com.productverse.backend.brand.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BrandDecisionRequest(
        @NotBlank(message = "A reason is required")
        @Size(max = 1000)
        String reason
) {}
