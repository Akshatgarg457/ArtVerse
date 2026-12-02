package com.productverse.backend.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank(message = "Email or username is required")
        String identifier,

        @NotBlank(message = "Security answer is required")
        String answer,

        @NotBlank(message = "New password is required")
        @Size(min = 8, max = 100, message = "New password must be between 8 and 100 characters")
        String newPassword,

        @NotBlank(message = "Please confirm your new password")
        String confirmPassword
) {}
