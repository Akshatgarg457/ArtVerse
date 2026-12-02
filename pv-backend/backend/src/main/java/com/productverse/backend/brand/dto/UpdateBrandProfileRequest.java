package com.productverse.backend.brand.dto;

import jakarta.validation.constraints.Size;

public record UpdateBrandProfileRequest(
        @Size(min = 2, max = 150) String brandName,
        @Size(min = 2, max = 150) String ownerName,
        @Size(max = 30) String contactNumber,
        @Size(max = 5000) String description,
        @Size(max = 500) String logoUrl,
        @Size(max = 500) String coverImageUrl,
        @Size(max = 500) String websiteUrl,
        @Size(max = 1000) String businessAddress,
        @Size(max = 500) String businessRegistrationInfo,
        @Size(max = 100) String brandCategory,
        @Size(max = 1000) String socialLinks
) {}
