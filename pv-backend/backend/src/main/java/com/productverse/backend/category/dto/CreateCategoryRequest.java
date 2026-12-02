package com.productverse.backend.category.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateCategoryRequest(
        @NotBlank(message = "Category name is required")
        @Size(max = 100)
        String name,

        @Size(max = 255)
        String slug,

        @Size(max = 500)
        String description,

        @Size(max = 500)
        String imageUrl,

        Long parentId,

        Integer displayOrder
) {}
