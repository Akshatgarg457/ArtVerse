package com.productverse.backend.review.dto;

import jakarta.validation.constraints.*;

public record CreateReviewRequest(
        @Min(value = 1, message = "Rating must be at least 1")
        @Max(value = 5, message = "Rating must be at most 5")
        int rating,

        @Size(max = 255, message = "Title must not exceed 255 characters")
        String title,

        @Size(max = 5000, message = "Review body must not exceed 5000 characters")
        String body
) {}
