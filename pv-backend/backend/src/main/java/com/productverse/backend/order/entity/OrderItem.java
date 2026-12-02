package com.productverse.backend.order.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "order_items", indexes = {
        @Index(name = "idx_order_items_order", columnList = "order_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    // Snapshot fields — preserved even if catalog changes later
    @Column(nullable = false)
    private Long productId;

    @Column(nullable = false, length = 255)
    private String productName;

    @Column(nullable = false, length = 100)
    private String productSku;

    @Column(nullable = false)
    private Long variantId;

    @Column(nullable = false, length = 100)
    private String variantSku;

    @Column(length = 50)
    private String size;

    @Column(length = 50)
    private String color;

    @Column(length = 50)
    private String fit;

    @Column(length = 50)
    private String sleeveType;

    // Optional design reference
    private Long designId;

    @Column(length = 255)
    private String designName;

    @Column(nullable = false)
    private int quantity;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal lineTotal;

    @Column(length = 500)
    private String thumbnailUrl;

    // Brand ownership snapshot for item-level fulfilment
    private Long brandId;

    @Builder.Default
    @Column(nullable = false, length = 20)
    private String fulfilmentStatus = "PENDING";

    @Column(length = 100)
    private String trackingNumber;

    @Column(length = 100)
    private String carrier;

    private java.time.Instant shippedAt;

    private java.time.Instant deliveredAt;
}
