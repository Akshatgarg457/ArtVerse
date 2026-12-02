package com.productverse.backend.brand.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record BrandDashboardDto(
        int totalProducts,
        int publishedProducts,
        int pendingApprovals,
        int rejectedProducts,
        int drafts,
        long totalOrders,
        long pendingOrders,
        long completedOrders,
        BigDecimal totalSales,
        BigDecimal monthlyRevenue,
        long totalReviews,
        Double averageRating,
        long lowStockVariants,
        List<BrandOrderDto> recentOrders
) {
    public record BrandOrderDto(
            Long id,
            String orderNumber,
            String orderStatus,
            String paymentStatus,
            Instant createdAt,
            String customerName,
            String shippingName,
            String shippingAddressLine1,
            String shippingAddressLine2,
            String shippingCity,
            String shippingState,
            String shippingPincode,
            String shippingCountry,
            String shippingPhone,
            BigDecimal brandSubtotal,
            List<BrandOrderItemDto> items
    ) {}

    public record BrandOrderItemDto(
            Long id,
            Long productId,
            String productName,
            String sku,
            String size,
            String color,
            int quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal,
            String fulfilmentStatus,
            String trackingNumber,
            String carrier,
            Instant shippedAt,
            Instant deliveredAt
    ) {}
}
