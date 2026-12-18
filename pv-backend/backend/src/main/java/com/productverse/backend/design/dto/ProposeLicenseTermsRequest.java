package com.productverse.backend.design.dto;

import com.productverse.backend.design.entity.DesignInterest.LicenseType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record ProposeLicenseTermsRequest(
        @NotNull LicenseType licenseType,
        @NotNull @DecimalMin("1.00") BigDecimal askingPrice
) {}
