package com.productverse.backend.design.repository;

import com.productverse.backend.design.entity.DesignInterest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DesignInterestRepository extends JpaRepository<DesignInterest, Long> {
    Optional<DesignInterest> findByDesignIdAndBrandId(Long designId, Long brandId);
    List<DesignInterest> findByDesignOwnerIdOrderByCreatedAtDesc(Long ownerId);
    List<DesignInterest> findByBrandIdOrderByCreatedAtDesc(Long brandId);
}
