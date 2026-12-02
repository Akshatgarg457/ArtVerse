package com.productverse.backend.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateSecurityQuestionRequest(
        @NotBlank(message = "Current password is required")
        String currentPassword,

        @NotBlank(message = "Security question is required")
        @Size(max = 120)
        String question,

        @NotBlank(message = "Security answer is required")
        @Size(max = 200)
        String answer
) {}
