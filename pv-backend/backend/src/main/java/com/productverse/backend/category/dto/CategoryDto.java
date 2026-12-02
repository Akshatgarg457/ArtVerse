package com.productverse.backend.category.dto;

import java.util.List;

public record CategoryDto(
        Long id,
        String name,
        String slug,
        String description,
        String imageUrl,
        Long parentId,
        List<CategoryDto> subcategories,
        boolean active,
        Integer displayOrder
) {}
