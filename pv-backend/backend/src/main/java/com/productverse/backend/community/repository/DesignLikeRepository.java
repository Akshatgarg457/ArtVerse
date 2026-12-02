package com.productverse.backend.community.repository;

import com.productverse.backend.community.entity.DesignLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DesignLikeRepository extends JpaRepository<DesignLike, Long> {

    Optional<DesignLike> findByDesignIdAndUserId(Long designId, Long userId);

    long countByDesignId(Long designId);

    boolean existsByDesignIdAndUserId(Long designId, Long userId);

    void deleteByDesignIdAndUserId(Long designId, Long userId);

    @Query("""
            SELECT l FROM DesignLike l
            JOIN FETCH l.user
            WHERE l.design.id = :designId
            ORDER BY l.createdAt DESC
            """)
    List<DesignLike> findLikers(@Param("designId") Long designId);

    @Query("""
            SELECT COUNT(l) FROM DesignLike l
            WHERE l.design.product.brand.id = :brandId
            """)
    long countBrandLikes(@Param("brandId") Long brandId);
}
