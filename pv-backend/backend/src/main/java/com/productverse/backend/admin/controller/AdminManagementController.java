package com.productverse.backend.admin.controller;

import com.productverse.backend.admin.dto.AdminAnalyticsDto;
import com.productverse.backend.admin.dto.AdminDashboardDto;
import com.productverse.backend.admin.dto.AdminPaymentDto;
import com.productverse.backend.admin.dto.AdminReviewDto;
import com.productverse.backend.admin.dto.UpdateSettingRequest;
import com.productverse.backend.admin.service.AdminManagementService;
import com.productverse.backend.audit.service.AuditService;
import com.productverse.backend.brand.dto.BrandDecisionRequest;
import com.productverse.backend.brand.dto.BrandProfileDto;
import com.productverse.backend.brand.dto.BrandStatusHistoryDto;
import com.productverse.backend.brand.enums.BrandStatus;
import com.productverse.backend.brand.service.BrandService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.product.dto.ApprovalHistoryDto;
import com.productverse.backend.product.dto.ProductDto;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.service.ProductService;
import com.productverse.backend.report.dto.ReportDto;
import com.productverse.backend.report.dto.ResolveReportRequest;
import com.productverse.backend.report.service.ReportService;
import com.productverse.backend.settings.dto.PlatformSettingDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin Management", description = "Platform management: brands, approvals, payments, reports, settings")
public class AdminManagementController {

    private final AdminManagementService adminService;
    private final BrandService brandService;
    private final ProductService productService;
    private final ReportService reportService;
    private final AuditService auditService;

    public AdminManagementController(AdminManagementService adminService,
                                     BrandService brandService,
                                     ProductService productService,
                                     ReportService reportService,
                                     AuditService auditService) {
        this.adminService = adminService;
        this.brandService = brandService;
        this.productService = productService;
        this.reportService = reportService;
        this.auditService = auditService;
    }

    // ── Dashboard & analytics ────────────────────────────────────────────────

    @GetMapping("/dashboard")
    @Operation(summary = "Platform dashboard statistics (real data)")
    public ResponseEntity<ApiResponse<AdminDashboardDto>> dashboard() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.dashboard()));
    }

    @GetMapping("/analytics")
    @Operation(summary = "Platform sales analytics for a trailing window")
    public ResponseEntity<ApiResponse<AdminAnalyticsDto>> analytics(
            @RequestParam(defaultValue = "30") int days) {
        int window = Math.min(Math.max(days, 1), 365);
        Instant to = Instant.now();
        Instant from = to.minusSeconds(window * 86_400L);
        return ResponseEntity.ok(ApiResponse.ok(adminService.analytics(from, to)));
    }

    // ── Brands ───────────────────────────────────────────────────────────────

    @GetMapping("/brands")
    @Operation(summary = "List brand profiles with optional status/search filters")
    public ResponseEntity<ApiResponse<PageResponse<BrandProfileDto>>> listBrands(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        BrandStatus bs = parseBrandStatus(status);
        return ResponseEntity.ok(ApiResponse.ok(brandService.list(bs, search,
                PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending()))));
    }

    @GetMapping("/brands/{id}")
    @Operation(summary = "Get a brand profile")
    public ResponseEntity<ApiResponse<BrandProfileDto>> getBrand(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(brandService.getById(id)));
    }

    @GetMapping("/brands/{id}/history")
    @Operation(summary = "Brand status change history")
    public ResponseEntity<ApiResponse<List<BrandStatusHistoryDto>>> brandHistory(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(brandService.history(id)));
    }

    @PostMapping("/brands/{id}/approve")
    @Operation(summary = "Approve a brand application")
    public ResponseEntity<ApiResponse<BrandProfileDto>> approveBrand(
            @AuthenticationPrincipal UserDetails admin, @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                brandService.approve(admin.getUsername(), id)));
    }

    @PostMapping("/brands/{id}/reject")
    @Operation(summary = "Reject a brand application with a reason")
    public ResponseEntity<ApiResponse<BrandProfileDto>> rejectBrand(
            @AuthenticationPrincipal UserDetails admin,
            @PathVariable Long id,
            @Valid @RequestBody BrandDecisionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                brandService.reject(admin.getUsername(), id, request.reason())));
    }

    @PostMapping("/brands/{id}/suspend")
    @Operation(summary = "Suspend an approved brand")
    public ResponseEntity<ApiResponse<BrandProfileDto>> suspendBrand(
            @AuthenticationPrincipal UserDetails admin,
            @PathVariable Long id,
            @Valid @RequestBody BrandDecisionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                brandService.suspend(admin.getUsername(), id, request.reason())));
    }

    @PostMapping("/brands/{id}/reactivate")
    @Operation(summary = "Reactivate a suspended brand")
    public ResponseEntity<ApiResponse<BrandProfileDto>> reactivateBrand(
            @AuthenticationPrincipal UserDetails admin, @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                brandService.reactivate(admin.getUsername(), id)));
    }

    // ── Products ─────────────────────────────────────────────────────────────

    @GetMapping("/products")
    @Operation(summary = "List all products with optional status filter")
    public ResponseEntity<ApiResponse<PageResponse<ProductDto>>> listProducts(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(productService.adminList(status,
                PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending()))));
    }

    @GetMapping("/products/{id}")
    @Operation(summary = "Get a product with variants (admin view)")
    public ResponseEntity<ApiResponse<ProductDto>> getProduct(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getAdminProduct(id)));
    }

    @GetMapping("/products/pending")
    @Operation(summary = "Products awaiting approval, oldest first")
    public ResponseEntity<ApiResponse<PageResponse<ProductDto>>> pendingProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(productService.adminList(
                ProductStatus.PENDING_APPROVAL.name(),
                PageRequest.of(page, Math.min(size, 100)))));
    }

    @PostMapping("/products/{id}/approve")
    @Operation(summary = "Approve a pending product")
    public ResponseEntity<ApiResponse<ProductDto>> approveProduct(
            @AuthenticationPrincipal UserDetails admin, @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.approveProduct(admin.getUsername(), id)));
    }

    @PostMapping("/products/{id}/reject")
    @Operation(summary = "Reject a pending product with a reason")
    public ResponseEntity<ApiResponse<ProductDto>> rejectProduct(
            @AuthenticationPrincipal UserDetails admin,
            @PathVariable Long id,
            @Valid @RequestBody BrandDecisionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.rejectProduct(admin.getUsername(), id, request.reason())));
    }

    @PostMapping("/products/{id}/suspend")
    @Operation(summary = "Suspend a product")
    public ResponseEntity<ApiResponse<ProductDto>> suspendProduct(
            @AuthenticationPrincipal UserDetails admin,
            @PathVariable Long id,
            @Valid @RequestBody BrandDecisionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.suspendProduct(admin.getUsername(), id, request.reason())));
    }

    @PostMapping("/products/{id}/restore")
    @Operation(summary = "Restore a suspended product (returns it to unpublished)")
    public ResponseEntity<ApiResponse<ProductDto>> restoreProduct(
            @AuthenticationPrincipal UserDetails admin, @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.restoreProduct(admin.getUsername(), id)));
    }

    @PostMapping("/products/{id}/unpublish")
    @Operation(summary = "Force-unpublish a product from the marketplace")
    public ResponseEntity<ApiResponse<ProductDto>> unpublishProduct(
            @AuthenticationPrincipal UserDetails admin, @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.unpublishProduct(admin.getUsername(), id)));
    }

    @GetMapping("/products/{id}/history")
    @Operation(summary = "Product approval history")
    public ResponseEntity<ApiResponse<List<ApprovalHistoryDto>>> productHistory(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.approvalHistory(id)));
    }

    // ── Payments (read-only; payment status changes only via verified webhooks) ──

    @GetMapping("/payments")
    @Operation(summary = "List payment transactions")
    public ResponseEntity<ApiResponse<PageResponse<AdminPaymentDto>>> payments(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.payments(status,
                PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending()))));
    }

    // ── Content reports ──────────────────────────────────────────────────────

    @GetMapping("/reports")
    @Operation(summary = "List content reports")
    public ResponseEntity<ApiResponse<PageResponse<ReportDto>>> reports(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(reportService.list(status,
                PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending()))));
    }

    @PatchMapping("/reports/{id}")
    @Operation(summary = "Resolve or dismiss a content report")
    public ResponseEntity<ApiResponse<ReportDto>> resolveReport(
            @AuthenticationPrincipal UserDetails admin,
            @PathVariable Long id,
            @Valid @RequestBody ResolveReportRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                reportService.resolve(admin.getUsername(), id, request)));
    }

    // ── Reviews moderation ───────────────────────────────────────────────────

    @GetMapping("/reviews")
    @Operation(summary = "List product reviews across the platform")
    public ResponseEntity<ApiResponse<PageResponse<AdminReviewDto>>> reviews(
            @RequestParam(required = false) Integer rating,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.reviews(rating, search,
                PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending()))));
    }

    @DeleteMapping("/reviews/{id}")
    @Operation(summary = "Remove a review (moderation)")
    public ResponseEntity<ApiResponse<Void>> deleteReview(
            @AuthenticationPrincipal UserDetails admin,
            @PathVariable Long id) {
        adminService.deleteReview(admin.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.message("Review removed"));
    }

    // ── Settings ─────────────────────────────────────────────────────────────

    @GetMapping("/settings")
    @Operation(summary = "List platform settings")
    public ResponseEntity<ApiResponse<List<PlatformSettingDto>>> settings() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.settings()));
    }

    @PutMapping("/settings/{key}")
    @Operation(summary = "Update a platform setting (e.g. commission percentage)")
    public ResponseEntity<ApiResponse<PlatformSettingDto>> updateSetting(
            @AuthenticationPrincipal UserDetails admin,
            @PathVariable String key,
            @Valid @RequestBody UpdateSettingRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.updateSetting(
                admin.getUsername(), key, request.value(), request.description())));
    }

    // ── Audit logs ───────────────────────────────────────────────────────────

    @GetMapping("/audit-logs")
    @Operation(summary = "Audit trail of administrative actions")
    public ResponseEntity<ApiResponse<PageResponse<?>>> auditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(auditService.list(
                PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending()))));
    }

    private BrandStatus parseBrandStatus(String status) {
        if (status == null || status.isBlank()) return null;
        try {
            return BrandStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessException("Invalid brand status: " + status);
        }
    }
}
