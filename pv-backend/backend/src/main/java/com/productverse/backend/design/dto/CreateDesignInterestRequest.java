package com.productverse.backend.design.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateDesignInterestRequest(
        @NotBlank @Size(max = 1000) String message
) {}
