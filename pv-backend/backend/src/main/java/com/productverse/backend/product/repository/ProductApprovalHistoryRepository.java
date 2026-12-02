package com.productverse.backend.product.repository;

import com.productverse.backend.product.entity.ProductApprovalHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductApprovalHistoryRepository extends JpaRepository<ProductApprovalHistory, Long> {

    List<ProductApprovalHistory> findByProductIdOrderByCreatedAtDesc(Long productId);
}
