package com.productverse.backend.review.repository;

import com.productverse.backend.review.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    @Query("SELECT r FROM Review r WHERE r.product.id = :productId AND r.deleted = false")
    Page<Review> findByProductId(@Param("productId") Long productId, Pageable pageable);

    Optional<Review> findByProductIdAndUserId(Long productId, Long userId);

    boolean existsByProductIdAndUserId(Long productId, Long userId);

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.product.id = :productId AND r.deleted = false")
    Double findAverageRatingByProductId(@Param("productId") Long productId);

    @Query("SELECT COUNT(r) FROM Review r WHERE r.product.id = :productId AND r.deleted = false")
    long countByProductId(@Param("productId") Long productId);

    @Query("""
            SELECT r FROM Review r
            WHERE r.product.brand.id = :brandId AND r.deleted = false
              AND (:productId IS NULL OR r.product.id = :productId)
              AND (:rating IS NULL OR r.rating = :rating)
            ORDER BY r.createdAt DESC
            """)
    Page<Review> findBrandReviews(@Param("brandId") Long brandId,
                                  @Param("productId") Long productId,
                                  @Param("rating") Integer rating,
                                  Pageable pageable);

    @Query("SELECT COUNT(r) FROM Review r WHERE r.product.brand.id = :brandId AND r.deleted = false")
    long countByBrandId(@Param("brandId") Long brandId);

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.product.brand.id = :brandId AND r.deleted = false")
    Double averageRatingByBrandId(@Param("brandId") Long brandId);

    @Query("SELECT r FROM Review r WHERE r.id = :reviewId AND r.product.brand.id = :brandId")
    Optional<Review> findByIdAndBrandId(@Param("reviewId") Long reviewId, @Param("brandId") Long brandId);

    Optional<Review> findByIdAndProductId(Long id, Long productId);

    long countByDeletedFalse();

    @Query("""
            SELECT r FROM Review r
            WHERE r.deleted = false
              AND (:rating IS NULL OR r.rating = :rating)
              AND (:search IS NULL
                   OR LOWER(r.product.name) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(r.user.displayName) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY r.createdAt DESC
            """)
    Page<Review> findAdminReviews(@Param("rating") Integer rating,
                                  @Param("search") String search,
                                  Pageable pageable);
}
