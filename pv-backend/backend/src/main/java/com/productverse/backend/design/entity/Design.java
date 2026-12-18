package com.productverse.backend.design.entity;

import com.productverse.backend.design.enums.DesignStatus;
import com.productverse.backend.product.entity.Product;
import com.productverse.backend.product.entity.ProductVariant;
import com.productverse.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

@Entity
@Table(name = "designs", indexes = {
        @Index(name = "idx_designs_owner", columnList = "owner_id"),
        @Index(name = "idx_designs_status", columnList = "status"),
        @Index(name = "idx_designs_product", columnList = "product_id"),
        @Index(name = "idx_designs_original", columnList = "original_design_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Design {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(length = 1000)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "variant_id")
    private ProductVariant variant;

    // Selected product options
    @Column(length = 50)
    private String selectedColor;

    @Column(length = 50)
    private String selectedSize;

    @Column(length = 50)
    private String selectedFit;

    @Column(length = 50)
    private String selectedSleeveType;

    // Artwork metadata stored as JSON text
    @Column(columnDefinition = "MEDIUMTEXT")
    private String frontArtworkJson;

    @Column(columnDefinition = "MEDIUMTEXT")
    private String backArtworkJson;

    // Canvas/editor full state JSON (position, scale, rotation, layers)
    @Column(columnDefinition = "MEDIUMTEXT")
    private String editorStateJson;

    // Preview image references (server-generated URLs)
    @Column(length = 500)
    private String frontPreviewUrl;

    @Column(length = 500)
    private String backPreviewUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DesignStatus status;

    // Remix relationship
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "original_design_id")
    private Design originalDesign;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "remixed_from_user_id")
    private User remixedFromUser;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;
}
