package com.productverse.backend.brand.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BrandReplyRequest(
        @NotBlank(message = "Reply text is required")
        @Size(max = 2000)
        String reply
) {}
