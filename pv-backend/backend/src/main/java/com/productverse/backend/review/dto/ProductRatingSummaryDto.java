package com.productverse.backend.review.dto;

public record ProductRatingSummaryDto(
        Long productId,
        Double averageRating,
        long reviewCount
) {}
