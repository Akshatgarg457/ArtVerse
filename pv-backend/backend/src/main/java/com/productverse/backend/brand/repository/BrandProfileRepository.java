package com.productverse.backend.brand.repository;

import com.productverse.backend.brand.entity.BrandProfile;
import com.productverse.backend.brand.enums.BrandStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BrandProfileRepository extends JpaRepository<BrandProfile, Long> {

    Optional<BrandProfile> findByUserId(Long userId);

    boolean existsByBrandNameIgnoreCase(String brandName);

    Page<BrandProfile> findByStatusOrderByCreatedAtDesc(BrandStatus status, Pageable pageable);

    Page<BrandProfile> findAllByOrderByCreatedAtDesc(Pageable pageable);

    long countByStatus(BrandStatus status);

    @Query("""
            SELECT b FROM BrandProfile b
            WHERE (:status IS NULL OR b.status = :status)
              AND (:search IS NULL OR LOWER(b.brandName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(b.businessEmail) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(b.ownerName) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY b.createdAt DESC
            """)
    Page<BrandProfile> search(@Param("status") BrandStatus status,
                              @Param("search") String search,
                              Pageable pageable);
}
