package com.productverse.backend.brand.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record BrandAnalyticsDto(
        Instant from,
        Instant to,
        BigDecimal grossSales,
        BigDecimal commissionPercent,
        BigDecimal commissionAmount,
        BigDecimal netPayout,
        long orders,
        BigDecimal averageOrderValue,
        List<BestSeller> bestSellers,
        List<MonthlyPoint> monthly
) {
    public record BestSeller(String productName, long units, BigDecimal revenue) {}
    public record MonthlyPoint(String month, BigDecimal revenue) {}
}
