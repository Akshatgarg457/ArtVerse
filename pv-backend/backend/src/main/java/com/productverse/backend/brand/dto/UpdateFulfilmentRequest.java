package com.productverse.backend.brand.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateFulfilmentRequest(
        @NotBlank(message = "Fulfilment status is required")
        String status,
        String trackingNumber,
        String carrier
) {}
