package com.productverse.backend.brand.dto;

import java.time.Instant;

public record BrandProfileDto(
        Long id,
        Long userId,
        String brandName,
        String ownerName,
        String businessEmail,
        String contactNumber,
        String description,
        String logoUrl,
        String coverImageUrl,
        String websiteUrl,
        String businessAddress,
        String businessRegistrationInfo,
        String brandCategory,
        String socialLinks,
        String status,
        String rejectionReason,
        String accountStatus,
        Instant submittedAt,
        Instant reviewedAt,
        Instant createdAt
) {}
