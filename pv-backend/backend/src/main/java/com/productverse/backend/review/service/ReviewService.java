package com.productverse.backend.review.service;

import com.productverse.backend.common.exception.AccessDeniedException;
import com.productverse.backend.common.exception.BusinessException;
import com.productverse.backend.common.exception.ConflictException;
import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.common.response.PageResponse;
import com.productverse.backend.notification.service.NotificationService;
import com.productverse.backend.product.entity.Product;
import com.productverse.backend.product.enums.ProductStatus;
import com.productverse.backend.product.repository.ProductRepository;
import com.productverse.backend.review.dto.CreateReviewRequest;
import com.productverse.backend.review.dto.ProductRatingSummaryDto;
import com.productverse.backend.review.dto.ReviewDto;
import com.productverse.backend.review.entity.Review;
import com.productverse.backend.review.repository.ReviewRepository;
import com.productverse.backend.user.entity.User;
import com.productverse.backend.user.enums.UserRole;
import com.productverse.backend.user.service.UserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserService userService;
    private final NotificationService notificationService;

    public ReviewService(
            ReviewRepository reviewRepository,
            ProductRepository productRepository,
            UserService userService,
            NotificationService notificationService
    ) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.userService = userService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ReviewDto createReview(String userEmail, Long productId, CreateReviewRequest req) {
        User user = userService.findByEmailOrThrow(userEmail);
        Product product = findActiveProductOrThrow(productId);

        if (reviewRepository.existsByProductIdAndUserId(productId, user.getId())) {
            throw new ConflictException("You have already reviewed this product");
        }

        Review review = Review.builder()
                .product(product)
                .user(user)
                .rating(req.rating())
                .title(req.title())
                .body(req.body())
                .verified(false) // could check order history here
                .build();

        Review saved = reviewRepository.save(review);
        if (product.getBrand() != null) {
            notificationService.notifyUser(product.getBrand().getId(), "NEW_REVIEW",
                    "New review received",
                    user.getDisplayName() + " rated " + product.getName() + " " + req.rating() + "/5.",
                    "/brand?tab=reviews");
        }
        return toDto(saved);
    }

    public PageResponse<ReviewDto> getProductReviews(Long productId, Pageable pageable) {
        findActiveProductOrThrow(productId);
        Page<ReviewDto> page = reviewRepository.findByProductId(productId, pageable)
                .map(this::toDto);
        return PageResponse.of(page);
    }

    public ProductRatingSummaryDto getRatingSummary(Long productId) {
        findActiveProductOrThrow(productId);
        Double avg = reviewRepository.findAverageRatingByProductId(productId);
        long count = reviewRepository.countByProductId(productId);
        return new ProductRatingSummaryDto(productId, avg, count);
    }

    @Transactional
    public ReviewDto updateReview(String userEmail, Long productId, CreateReviewRequest req) {
        User user = userService.findByEmailOrThrow(userEmail);
        Review review = reviewRepository.findByProductIdAndUserId(productId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));

        review.setRating(req.rating());
        if (req.title() != null) review.setTitle(req.title());
        if (req.body() != null) review.setBody(req.body());
        return toDto(reviewRepository.save(review));
    }

    @Transactional
    public void deleteReview(String userEmail, Long productId, Long reviewId) {
        User user = userService.findByEmailOrThrow(userEmail);
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review", reviewId));

        if (!review.getProduct().getId().equals(productId)) {
            throw new ResourceNotFoundException("Review", reviewId);
        }
        boolean isAdmin = user.getRole() == UserRole.ADMIN;
        boolean isOwner = review.getUser().getId().equals(user.getId());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("You cannot delete this review");
        }

        review.setDeleted(true);
        reviewRepository.save(review);
    }

    private Product findActiveProductOrThrow(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
        if (product.getStatus() != ProductStatus.PUBLISHED) {
            throw new BusinessException("Product is not available for reviews");
        }
        return product;
    }

    private ReviewDto toDto(Review r) {
        return new ReviewDto(
                r.getId(), r.getProduct().getId(),
                r.getUser().getId(), r.getUser().getDisplayName(), r.getUser().getAvatarUrl(),
                r.getRating(), r.getTitle(), r.getBody(),
                r.isVerified(), r.getCreatedAt(), r.getUpdatedAt()
        );
    }
}
