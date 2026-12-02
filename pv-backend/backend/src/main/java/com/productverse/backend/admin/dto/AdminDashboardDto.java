package com.productverse.backend.admin.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record AdminDashboardDto(
        long totalUsers,
        long totalCustomers,
        long totalBrands,
        long pendingBrandApplications,
        long approvedBrands,
        long suspendedBrands,
        long totalProducts,
        long publishedProducts,
        long pendingProducts,
        long rejectedProducts,
        long totalOrders,
        long pendingOrders,
        long completedOrders,
        long cancelledOrders,
        BigDecimal grossRevenue,
        BigDecimal monthlyRevenue,
        long paidPayments,
        BigDecimal paidPaymentAmount,
        long openReports,
        List<MonthlyPoint> monthlyRevenueSeries,
        List<AuditEntry> recentActivity
) {
    public record MonthlyPoint(String month, BigDecimal revenue) {}

    public record AuditEntry(Long id, String actorEmail, String action, String entityType,
                             Long entityId, String details, Instant createdAt) {}
}
