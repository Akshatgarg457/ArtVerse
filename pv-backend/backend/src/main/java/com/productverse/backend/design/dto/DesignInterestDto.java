package com.productverse.backend.design.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record DesignInterestDto(Long id, Long designId, String designName,
                                Long brandId, String brandName, String message,
                                String status, String licenseType, BigDecimal askingPrice,
                                Instant createdAt, Instant updatedAt) {}
