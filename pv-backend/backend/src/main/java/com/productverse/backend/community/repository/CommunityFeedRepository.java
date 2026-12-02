package com.productverse.backend.community.repository;

import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.enums.DesignStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface CommunityFeedRepository extends JpaRepository<Design, Long> {

    @Query("SELECT d FROM Design d WHERE d.status = 'PUBLISHED' ORDER BY d.createdAt DESC")
    Page<Design> findRecentPublished(Pageable pageable);

    @Query("""
            SELECT d FROM Design d
            WHERE d.status = 'PUBLISHED'
              AND (:productId IS NULL OR d.product.id = :productId)
            ORDER BY d.createdAt DESC
            """)
    Page<Design> findFeedByProduct(@Param("productId") Long productId, Pageable pageable);

    @Query("""
            SELECT d FROM Design d
            LEFT JOIN DesignLike l ON l.design.id = d.id
            WHERE d.status = 'PUBLISHED'
            GROUP BY d.id
            ORDER BY COUNT(l.id) DESC, d.createdAt DESC
            """)
    Page<Design> findPopularPublished(Pageable pageable);
}
