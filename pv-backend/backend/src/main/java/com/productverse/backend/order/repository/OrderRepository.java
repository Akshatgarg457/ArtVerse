package com.productverse.backend.order.repository;

import com.productverse.backend.order.entity.Order;
import com.productverse.backend.order.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("SELECT o FROM Order o LEFT JOIN FETCH o.items WHERE o.id = :id")
    Optional<Order> findByIdWithItems(@Param("id") Long id);

    @Query("SELECT o FROM Order o WHERE o.id = :id AND o.user.id = :userId")
    Optional<Order> findByIdAndUserId(@Param("id") Long id, @Param("userId") Long userId);

    Page<Order> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Page<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status, Pageable pageable);

    Optional<Order> findByOrderNumber(String orderNumber);

    boolean existsByOrderNumber(String orderNumber);

    long countByStatus(OrderStatus status);

    // ── Brand-scoped queries (order-item ownership) ─────────────────────────

    @Query("""
            SELECT o FROM Order o
            WHERE EXISTS (SELECT 1 FROM OrderItem i WHERE i.order = o AND i.brandId = :brandId)
              AND (:status IS NULL OR o.status = :status)
            ORDER BY o.createdAt DESC
            """)
    Page<Order> findBrandOrders(@Param("brandId") Long brandId,
                                @Param("status") OrderStatus status,
                                Pageable pageable);

    @Query("""
            SELECT DISTINCT o FROM Order o LEFT JOIN FETCH o.items
            WHERE o.id = :orderId
              AND EXISTS (SELECT 1 FROM OrderItem i WHERE i.order = o AND i.brandId = :brandId)
            """)
    Optional<Order> findBrandOrder(@Param("brandId") Long brandId, @Param("orderId") Long orderId);

    @Query("""
            SELECT COALESCE(SUM(i.lineTotal), 0) FROM OrderItem i
            WHERE i.brandId = :brandId AND i.order.status IN :statuses
            """)
    BigDecimal sumBrandRevenue(@Param("brandId") Long brandId,
                               @Param("statuses") List<OrderStatus> statuses);

    @Query("""
            SELECT COALESCE(SUM(i.lineTotal), 0) FROM OrderItem i
            WHERE i.brandId = :brandId AND i.order.status IN :statuses
              AND i.order.createdAt >= :since AND i.order.createdAt < :until
            """)
    BigDecimal sumBrandRevenueBetween(@Param("brandId") Long brandId,
                                      @Param("statuses") List<OrderStatus> statuses,
                                      @Param("since") Instant since,
                                      @Param("until") Instant until);

    @Query("SELECT COUNT(DISTINCT i.order.id) FROM OrderItem i WHERE i.brandId = :brandId")
    long countBrandOrders(@Param("brandId") Long brandId);

    @Query("""
            SELECT COUNT(DISTINCT i.order.id) FROM OrderItem i
            WHERE i.brandId = :brandId AND i.order.status IN :statuses
            """)
    long countBrandOrdersByStatus(@Param("brandId") Long brandId,
                                  @Param("statuses") List<OrderStatus> statuses);

    @Query("""
            SELECT COUNT(DISTINCT i.order.id) FROM OrderItem i
            WHERE i.brandId = :brandId AND i.order.status IN :statuses
              AND i.order.createdAt >= :since AND i.order.createdAt < :until
            """)
    long countBrandOrdersBetween(@Param("brandId") Long brandId,
                                 @Param("statuses") List<OrderStatus> statuses,
                                 @Param("since") Instant since,
                                 @Param("until") Instant until);

    @Query(value = """
            SELECT DATE_FORMAT(o.created_at, '%Y-%m') AS ym, COALESCE(SUM(oi.line_total), 0) AS total
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE oi.brand_id = :brandId
              AND o.status IN ('CONFIRMED','PROCESSING','SHIPPED','DELIVERED')
              AND o.created_at >= :since
            GROUP BY ym
            ORDER BY ym
            """, nativeQuery = true)
    List<Object[]> monthlyBrandRevenue(@Param("brandId") Long brandId, @Param("since") Instant since);

    @Query(value = """
            SELECT oi.product_name, SUM(oi.quantity) AS units, COALESCE(SUM(oi.line_total), 0) AS revenue
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE oi.brand_id = :brandId
              AND o.status IN ('CONFIRMED','PROCESSING','SHIPPED','DELIVERED')
            GROUP BY oi.product_id, oi.product_name
            ORDER BY units DESC
            LIMIT 5
            """, nativeQuery = true)
    List<Object[]> bestSellingBrandProducts(@Param("brandId") Long brandId);

    @Query(value = """
            SELECT oi.variant_id, COALESCE(SUM(oi.quantity), 0) AS sold
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE oi.brand_id = :brandId AND o.status <> 'CANCELLED'
            GROUP BY oi.variant_id
            """, nativeQuery = true)
    List<Object[]> soldQuantityByVariant(@Param("brandId") Long brandId);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.status IN :statuses")
    BigDecimal sumPlatformRevenue(@Param("statuses") List<OrderStatus> statuses);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.status IN :statuses AND o.createdAt >= :since")
    BigDecimal sumPlatformRevenueSince(@Param("statuses") List<OrderStatus> statuses,
                                       @Param("since") Instant since);

    @Query("""
            SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o
            WHERE o.status IN :statuses AND o.createdAt >= :since AND o.createdAt < :until
            """)
    BigDecimal sumPlatformRevenueBetween(@Param("statuses") List<OrderStatus> statuses,
                                         @Param("since") Instant since,
                                         @Param("until") Instant until);

    long countByCreatedAtGreaterThanEqual(Instant since);

    long countByStatusInAndCreatedAtGreaterThanEqual(List<OrderStatus> statuses, Instant since);

    @Query(value = """
            SELECT oi.product_name, SUM(oi.quantity) AS units, COALESCE(SUM(oi.line_total), 0) AS revenue
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE o.status IN ('CONFIRMED','PROCESSING','SHIPPED','DELIVERED')
            GROUP BY oi.product_id, oi.product_name
            ORDER BY units DESC
            LIMIT 5
            """, nativeQuery = true)
    List<Object[]> bestSellingPlatformProducts();

    @Query(value = """
            SELECT DATE_FORMAT(o.created_at, '%Y-%m') AS ym, COALESCE(SUM(o.total_amount), 0) AS total
            FROM orders o
            WHERE o.status IN ('CONFIRMED','PROCESSING','SHIPPED','DELIVERED')
              AND o.created_at >= :since
            GROUP BY ym
            ORDER BY ym
            """, nativeQuery = true)
    List<Object[]> monthlyPlatformRevenue(@Param("since") Instant since);

    List<Order> findTop10ByOrderByCreatedAtDesc();
}
