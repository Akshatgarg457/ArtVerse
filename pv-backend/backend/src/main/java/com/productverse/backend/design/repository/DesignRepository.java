package com.productverse.backend.design.repository;

import com.productverse.backend.design.entity.Design;
import com.productverse.backend.design.enums.DesignStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DesignRepository extends JpaRepository<Design, Long> {

    Page<Design> findByOwnerIdOrderByUpdatedAtDesc(Long ownerId, Pageable pageable);

    Page<Design> findByStatusOrderByCreatedAtDesc(DesignStatus status, Pageable pageable);

    Optional<Design> findByIdAndOwnerId(Long id, Long ownerId);

    Optional<Design> findFirstByOwnerIdAndNameIgnoreCaseAndStatusNotOrderByUpdatedAtDesc(
            Long ownerId, String name, DesignStatus status);

    List<Design> findByOriginalDesignId(Long originalDesignId);

    long countByOriginalDesignId(Long originalDesignId);

    @Query("""
            SELECT d FROM Design d
            WHERE d.status = :status
              AND d.product IS NOT NULL
              AND d.product.brand.id = :brandId
            ORDER BY d.createdAt DESC
            """)
    Page<Design> findBrandProductDesigns(@Param("brandId") Long brandId,
                                         @Param("status") DesignStatus status,
                                         Pageable pageable);

    @Query("""
            SELECT COUNT(d) FROM Design d
            WHERE d.status = :status
              AND d.product IS NOT NULL
              AND d.product.brand.id = :brandId
            """)
    long countBrandProductDesigns(@Param("brandId") Long brandId,
                                  @Param("status") DesignStatus status);

    @Query("""
            SELECT COUNT(d) FROM Design d
            WHERE d.originalDesign IS NOT NULL
              AND d.originalDesign.product IS NOT NULL
              AND d.originalDesign.product.brand.id = :brandId
            """)
    long countBrandRemixes(@Param("brandId") Long brandId);
}
