package com.productverse.backend.brand.repository;

import com.productverse.backend.brand.entity.BrandStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BrandStatusHistoryRepository extends JpaRepository<BrandStatusHistory, Long> {

    List<BrandStatusHistory> findByBrandProfileIdOrderByCreatedAtDesc(Long brandProfileId);
}
