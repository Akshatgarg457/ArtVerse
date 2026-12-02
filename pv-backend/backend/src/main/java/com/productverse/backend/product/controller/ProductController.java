package com.productverse.backend.product.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.product.dto.*;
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

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
@Tag(name = "Products", description = "Product catalog browsing and management")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    // ── Public endpoints ────────────────────────────────────────────────────

    @GetMapping
    @Operation(summary = "Search and browse active products")
    public ResponseEntity<ApiResponse<PageResponse<ProductDto>>> searchProducts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("asc") ?
                Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), sort);
        ProductSearchRequest req = new ProductSearchRequest(search, categoryId, brandId, minPrice, maxPrice);
        return ResponseEntity.ok(ApiResponse.ok(productService.searchProducts(req, pageable)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get product details by ID")
    public ResponseEntity<ApiResponse<ProductDto>> getProduct(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProductById(id)));
    }

    @GetMapping("/slug/{slug}")
    @Operation(summary = "Get product by slug")
    public ResponseEntity<ApiResponse<ProductDto>> getProductBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProductBySlug(slug)));
    }

    @GetMapping("/{id}/variants")
    @Operation(summary = "Get available variants for a product")
    public ResponseEntity<ApiResponse<List<ProductVariantDto>>> getVariants(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getVariants(id)));
    }

    // ── Brand / Admin endpoints ─────────────────────────────────────────────

    @PostMapping
    @PreAuthorize("hasAnyRole('BRAND','ADMIN')")
    @Operation(summary = "Create a new product (brand or admin)")
    public ResponseEntity<ApiResponse<ProductDto>> createProduct(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody CreateProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Product created", productService.createProduct(user.getUsername(), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('BRAND','ADMIN')")
    @Operation(summary = "Update a product")
    public ResponseEntity<ApiResponse<ProductDto>> updateProduct(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody CreateProductRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(productService.updateProduct(user.getUsername(), id, request)));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAnyRole('BRAND','ADMIN')")
    @Operation(summary = "Publish a draft product")
    public ResponseEntity<ApiResponse<ProductDto>> publishProduct(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.publishProduct(user.getUsername(), id)));
    }

    @PostMapping("/{id}/deactivate")
    @PreAuthorize("hasAnyRole('BRAND','ADMIN')")
    @Operation(summary = "Deactivate a product")
    public ResponseEntity<ApiResponse<ProductDto>> deactivateProduct(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.deactivateProduct(user.getUsername(), id)));
    }

    @PostMapping("/{id}/variants")
    @PreAuthorize("hasAnyRole('BRAND','ADMIN')")
    @Operation(summary = "Add a variant to a product")
    public ResponseEntity<ApiResponse<ProductVariantDto>> addVariant(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody CreateVariantRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Variant added", productService.addVariant(user.getUsername(), id, request)));
    }

    @PatchMapping("/{id}/variants/{variantId}/stock")
    @PreAuthorize("hasAnyRole('BRAND','ADMIN')")
    @Operation(summary = "Update variant stock quantity")
    public ResponseEntity<ApiResponse<ProductVariantDto>> updateStock(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @PathVariable Long variantId,
            @RequestParam int quantity) {
        return ResponseEntity.ok(ApiResponse.ok(
                productService.updateVariantStock(user.getUsername(), id, variantId, quantity)));
    }
}
