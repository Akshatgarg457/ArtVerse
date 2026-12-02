package com.productverse.backend.community.repository;

import com.productverse.backend.community.entity.DesignComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DesignCommentRepository extends JpaRepository<DesignComment, Long> {

    @Query("SELECT c FROM DesignComment c WHERE c.design.id = :designId AND c.deleted = false ORDER BY c.createdAt ASC")
    Page<DesignComment> findActiveByDesignId(@Param("designId") Long designId, Pageable pageable);

    @Query("""
            SELECT c FROM DesignComment c
            JOIN FETCH c.user
            WHERE c.design.id = :designId AND c.deleted = false
            ORDER BY c.createdAt ASC
            """)
    List<DesignComment> findActiveListByDesignId(@Param("designId") Long designId);

    long countByDesignIdAndDeletedFalse(Long designId);

    @Query("""
            SELECT COUNT(c) FROM DesignComment c
            WHERE c.deleted = false AND c.design.product.brand.id = :brandId
            """)
    long countBrandComments(@Param("brandId") Long brandId);
}
