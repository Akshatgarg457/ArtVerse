package com.productverse.backend.admin.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record AdminAnalyticsDto(
        Instant from,
        Instant to,
        BigDecimal grossSales,
        long orders,
        BigDecimal averageOrderValue,
        long totalCustomers,
        long totalBrands,
        long activeProducts,
        List<MonthlyPoint> monthly,
        List<TopProduct> topProducts
) {
    public record MonthlyPoint(String month, BigDecimal revenue) {}
    public record TopProduct(String productName, long units, BigDecimal revenue) {}
}
