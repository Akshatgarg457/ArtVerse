package com.productverse.backend.admin.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateSettingRequest(
        @NotBlank(message = "A value is required")
        String value,
        String description
) {}
