package com.productverse.backend.review.controller;

import com.productverse.backend.common.response.ApiResponse;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.review.dto.CreateReviewRequest;
import com.productverse.backend.review.dto.ProductRatingSummaryDto;
import com.productverse.backend.review.dto.ReviewDto;
import com.productverse.backend.review.service.ReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/products/{productId}/reviews")
@Tag(name = "Reviews", description = "Product reviews and ratings")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping
    @Operation(summary = "List reviews for a product")
    public ResponseEntity<ApiResponse<PageResponse<ReviewDto>>> getReviews(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                reviewService.getProductReviews(productId,
                        PageRequest.of(page, Math.min(size, 50),
                                Sort.by("createdAt").descending()))));
    }

    @GetMapping("/summary")
    @Operation(summary = "Get rating summary for a product")
    public ResponseEntity<ApiResponse<ProductRatingSummaryDto>> getSummary(
            @PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.ok(reviewService.getRatingSummary(productId)));
    }

    @PostMapping
    @Operation(summary = "Submit a review for a product")
    public ResponseEntity<ApiResponse<ReviewDto>> createReview(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long productId,
            @Valid @RequestBody CreateReviewRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(reviewService.createReview(user.getUsername(), productId, request)));
    }

    @PutMapping("/my")
    @Operation(summary = "Update your review")
    public ResponseEntity<ApiResponse<ReviewDto>> updateReview(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long productId,
            @Valid @RequestBody CreateReviewRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                reviewService.updateReview(user.getUsername(), productId, request)));
    }

    @DeleteMapping("/{reviewId}")
    @Operation(summary = "Delete a review (owner or admin)")
    public ResponseEntity<ApiResponse<Void>> deleteReview(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long productId,
            @PathVariable Long reviewId) {
        reviewService.deleteReview(user.getUsername(), productId, reviewId);
        return ResponseEntity.ok(ApiResponse.message("Review deleted"));
    }
}
