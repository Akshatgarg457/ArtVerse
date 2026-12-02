package com.productverse.backend.product.repository;

import com.productverse.backend.product.entity.ProductVariant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {

    List<ProductVariant> findByProductId(Long productId);

    List<ProductVariant> findByProductIdAndAvailableTrue(Long productId);

    boolean existsBySku(String sku);

    Optional<ProductVariant> findByIdAndProductId(Long id, Long productId);

    @Query("SELECT v FROM ProductVariant v JOIN FETCH v.product p WHERE p.brand.id = :brandId ORDER BY p.name, v.sku")
    List<ProductVariant> findAllByBrandId(@Param("brandId") Long brandId);

    @Query("SELECT COUNT(v) FROM ProductVariant v WHERE v.product.brand.id = :brandId AND v.stockQuantity <= :threshold")
    long countLowStockByBrand(@Param("brandId") Long brandId, @Param("threshold") int threshold);
}
