package com.productverse.backend.design.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AiGenerateRequest(
        @NotBlank(message = "Prompt is required")
        @Size(min = 5, max = 500, message = "Prompt must be between 5 and 500 characters")
        String prompt,

        @Size(max = 200)
        String negativePrompt,

        String style,       // e.g. "realistic", "cartoon", "minimalist"
        String size         // e.g. "512x512", "1024x1024"
) {}
