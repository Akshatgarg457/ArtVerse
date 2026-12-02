package com.productverse.backend.brand.dto;

public record BrandCommunitySummaryDto(
        long publishedDesigns,
        long totalLikes,
        long totalComments,
        long totalRemixes
) {}
