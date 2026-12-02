package com.productverse.backend.brand.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterBrandRequest(
        @NotBlank(message = "Brand name is required")
        @Size(min = 2, max = 150)
        String brandName,

        @NotBlank(message = "Owner name is required")
        @Size(min = 2, max = 150)
        String ownerName,

        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 30, message = "Username must be between 3 and 30 characters")
        @Pattern(regexp = "^[A-Za-z0-9._-]+$",
                message = "Username may contain only letters, numbers, dots, underscores and hyphens")
        String username,

        @NotBlank(message = "Business email is required")
        @Email(message = "Business email must be a valid email address")
        @Size(max = 255)
        String businessEmail,

        @Size(max = 30)
        String contactNumber,

        @Size(max = 5000)
        String description,

        @Size(max = 500)
        String logoUrl,

        @Size(max = 500)
        String websiteUrl,

        @NotBlank(message = "Business address is required")
        @Size(max = 1000)
        String businessAddress,

        @Size(max = 500)
        String businessRegistrationInfo,

        @NotBlank(message = "Brand category is required")
        @Size(max = 100)
        String brandCategory,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters")
        String password,

        @NotBlank(message = "Please confirm your password")
        String confirmPassword,

        @NotBlank(message = "Security question is required")
        @Size(max = 120)
        String securityQuestion,

        @NotBlank(message = "Security answer is required")
        @Size(max = 200)
        String securityAnswer
) {}
