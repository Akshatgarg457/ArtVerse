package com.productverse.backend.brand.controller;

import com.productverse.backend.brand.dto.*;
import com.productverse.backend.brand.service.BrandDashboardService;
import com.productverse.backend.brand.service.BrandService;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.product.dto.ApprovalHistoryDto;
import com.productverse.backend.product.dto.CreateProductRequest;
import com.productverse.backend.product.dto.CreateVariantRequest;
import com.productverse.backend.product.dto.ProductDto;
import com.productverse.backend.product.dto.ProductVariantDto;
import com.productverse.backend.product.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;

@RestController
@RequestMapping("/api/v1/brand")
@PreAuthorize("hasRole('BRAND')")
@Tag(name = "Brand", description = "Brand seller dashboard and catalog management")
public class BrandController {

    private final BrandService brandService;
    private final BrandDashboardService dashboardService;
    private final ProductService productService;

    public BrandController(BrandService brandService,
                           BrandDashboardService dashboardService,
                           ProductService productService) {
        this.brandService = brandService;
        this.dashboardService = dashboardService;
        this.productService = productService;
    }

    // ── Profile ──────────────────────────────────────────────────────────────

    @GetMapping("/profile")
    @Operation(summary = "Get the authenticated brand's profile")
    public ResponseEntity<ApiResponse<BrandProfileDto>> getProfile(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok(brandService.getMyProfile(user.getUsername())));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update brand profile (sensitive changes trigger re-approval)")
    public ResponseEntity<ApiResponse<BrandProfileDto>> updateProfile(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody UpdateBrandProfileRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                brandService.updateMyProfile(user.getUsername(), request)));
    }

    @PostMapping("/profile/resubmit")
    @Operation(summary = "Resubmit a rejected brand application for review")
    public ResponseEntity<ApiResponse<BrandProfileDto>> resubmit(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok(
                brandService.resubmitApplication(user.getUsername())));
    }

    @GetMapping("/settings/notifications")
    @Operation(summary = "Get the brand owner's notification preferences")
    public ResponseEntity<ApiResponse<NotificationPreferencesDto>> getNotificationPreferences(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok(
                brandService.getNotificationPreferences(user.getUsername())));
    }

    @PutMapping("/settings/notifications")
    @Operation(summary = "Update the brand owner's notification preferences")
    public ResponseEntity<ApiResponse<NotificationPreferencesDto>> updateNotificationPreferences(
            @AuthenticationPrincipal UserDetails user,
            @RequestBody NotificationPreferencesDto request) {
        return ResponseEntity.ok(ApiResponse.ok(
                brandService.updateNotificationPreferences(user.getUsername(), request)));
    }

    // ── Dashboard ────────────────────────────────────────────────────────────

    @GetMapping("/overview")
    @Operation(summary = "Real-time brand dashboard statistics")
    public ResponseEntity<ApiResponse<BrandDashboardDto>> overview(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.overview(user.getUsername())));
    }

    // ── Products ─────────────────────────────────────────────────────────────

    @GetMapping("/products")
    @Operation(summary = "List the brand's products, optionally filtered by status")
    public ResponseEntity<ApiResponse<PageResponse<ProductDto>>> listProducts(
            @AuthenticationPrincipal UserDetails user,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        BrandProfileDto profile = brandService.getMyProfile(user.getUsername());
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100),
                Sort.by("updatedAt").descending());
        return ResponseEntity.ok(ApiResponse.ok(
                productService.getBrandProducts(profile.userId(), status, pageable)));
    }

    @PostMapping("/products")
    @Operation(summary = "Create a product draft")
    public ResponseEntity<ApiResponse<ProductDto>> createProduct(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody CreateProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Product draft created", productService.createProduct(user.getUsername(), request)));
    }

    @PutMapping("/products/{id}")
    @Operation(summary = "Update one of the brand's products")
    public ResponseEntity<ApiResponse<ProductDto>> updateProduct(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody CreateProductRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.updateProduct(user.getUsername(), id, request)));
    }

    @PostMapping("/products/{id}/submit")
    @Operation(summary = "Submit a product for admin approval")
    public ResponseEntity<ApiResponse<ProductDto>> submitProduct(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.submitForApproval(user.getUsername(), id)));
    }

    @PostMapping("/products/{id}/publish")
    @Operation(summary = "Publish an approved product to the marketplace")
    public ResponseEntity<ApiResponse<ProductDto>> publishProduct(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.publishProduct(user.getUsername(), id)));
    }

    @PostMapping("/products/{id}/unpublish")
    @Operation(summary = "Remove a product from the marketplace")
    public ResponseEntity<ApiResponse<ProductDto>> unpublishProduct(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.unpublishProduct(user.getUsername(), id)));
    }

    @GetMapping("/products/{id}")
    @Operation(summary = "Get one of the brand's products with variants")
    public ResponseEntity<ApiResponse<ProductDto>> getProduct(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        BrandProfileDto profile = brandService.getMyProfile(user.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(
                productService.getBrandProduct(profile.userId(), id)));
    }

    @GetMapping("/products/{id}/history")
    @Operation(summary = "Approval history for one of the brand's products")
    public ResponseEntity<ApiResponse<List<ApprovalHistoryDto>>> productHistory(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        BrandProfileDto profile = brandService.getMyProfile(user.getUsername());
        ProductDto product = productService.getBrandProduct(profile.userId(), id);
        return ResponseEntity.ok(ApiResponse.ok(productService.approvalHistory(product.id())));
    }

    @PostMapping("/products/{id}/variants")
    @Operation(summary = "Add a variant to one of the brand's products")
    public ResponseEntity<ApiResponse<ProductVariantDto>> addVariant(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody CreateVariantRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Variant added", productService.addVariant(user.getUsername(), id, request)));
    }

    @PatchMapping("/products/{id}/variants/{variantId}/stock")
    @Operation(summary = "Update stock for one of the brand's variants")
    public ResponseEntity<ApiResponse<ProductVariantDto>> updateStock(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @PathVariable Long variantId,
            @RequestParam int quantity) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.updateVariantStock(user.getUsername(), id, variantId, quantity)));
    }

    // ── Inventory ────────────────────────────────────────────────────────────

    @GetMapping("/inventory")
    @Operation(summary = "Inventory overview with sold quantities and low-stock flags")
    public ResponseEntity<ApiResponse<List<InventoryItemDto>>> inventory(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.inventory(user.getUsername())));
    }

    // ── Orders ───────────────────────────────────────────────────────────────

    @GetMapping("/orders")
    @Operation(summary = "Orders containing this brand's items")
    public ResponseEntity<ApiResponse<PageResponse<BrandDashboardDto.BrandOrderDto>>> orders(
            @AuthenticationPrincipal UserDetails user,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.orders(user.getUsername(), status,
                PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending()))));
    }

    @GetMapping("/orders/{orderId}")
    @Operation(summary = "Brand-scoped order detail")
    public ResponseEntity<ApiResponse<BrandDashboardDto.BrandOrderDto>> getOrder(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.ok(
                dashboardService.getOrder(user.getUsername(), orderId)));
    }

    @PatchMapping("/orders/{orderId}/items/{itemId}/fulfilment")
    @Operation(summary = "Update fulfilment status/tracking for a brand order item")
    public ResponseEntity<ApiResponse<BrandDashboardDto.BrandOrderDto>> updateFulfilment(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long orderId,
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateFulfilmentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.updateFulfilment(
                user.getUsername(), orderId, itemId, request)));
    }

    // ── Analytics ────────────────────────────────────────────────────────────

    @GetMapping("/analytics")
    @Operation(summary = "Sales analytics computed from real order data")
    public ResponseEntity<ApiResponse<BrandAnalyticsDto>> analytics(
            @AuthenticationPrincipal UserDetails user,
            @RequestParam(defaultValue = "30d") String range,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        Instant now = Instant.now();
        Instant fromInstant;
        Instant toInstant = to != null && !to.isBlank() ? Instant.parse(to) : now;

        switch (range) {
            case "today" -> fromInstant = LocalDate.now(ZoneOffset.UTC)
                    .atStartOfDay(ZoneOffset.UTC).toInstant();
            case "7d" -> fromInstant = now.minus(7, ChronoUnit.DAYS);
            case "90d" -> fromInstant = now.minus(90, ChronoUnit.DAYS);
            case "month" -> fromInstant = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1)
                    .atStartOfDay(ZoneOffset.UTC).toInstant();
            case "custom" -> {
                if (from == null || from.isBlank()) {
                    throw new BusinessException("Invalid range", "Custom range requires a from date");
                }
                fromInstant = Instant.parse(from);
            }
            default -> fromInstant = now.minus(30, ChronoUnit.DAYS);
        }

        return ResponseEntity.ok(ApiResponse.ok(
                dashboardService.analytics(user.getUsername(), fromInstant, toInstant)));
    }

    // ── Reviews ──────────────────────────────────────────────────────────────

    @GetMapping("/reviews")
    @Operation(summary = "Reviews for the brand's products")
    public ResponseEntity<ApiResponse<PageResponse<BrandReviewDto>>> reviews(
            @AuthenticationPrincipal UserDetails user,
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Integer rating,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.reviews(user.getUsername(),
                productId, rating, PageRequest.of(page, Math.min(size, 100),
                        Sort.by("createdAt").descending()))));
    }

    @PostMapping("/reviews/{reviewId}/reply")
    @Operation(summary = "Reply to a review on one of the brand's products")
    public ResponseEntity<ApiResponse<BrandReviewDto>> replyToReview(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long reviewId,
            @Valid @RequestBody BrandReplyRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.replyToReview(
                user.getUsername(), reviewId, request.reply())));
    }
}
