package com.productverse.backend.brand.entity;

import com.productverse.backend.brand.enums.BrandStatus;
import com.productverse.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

@Entity
@Table(name = "brand_profiles", indexes = {
        @Index(name = "idx_brand_status", columnList = "status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BrandProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false, length = 150)
    private String brandName;

    @Column(nullable = false, length = 150)
    private String ownerName;

    @Column(nullable = false, length = 255)
    private String businessEmail;

    @Column(length = 30)
    private String contactNumber;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 500)
    private String logoUrl;

    @Column(length = 500)
    private String coverImageUrl;

    @Column(length = 500)
    private String websiteUrl;

    @Column(length = 1000)
    private String businessAddress;

    @Column(length = 500)
    private String businessRegistrationInfo;

    @Column(length = 100)
    private String brandCategory;

    @Column(length = 1000)
    private String socialLinks;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private BrandStatus status;

    @Column(length = 1000)
    private String rejectionReason;

    private Instant submittedAt;

    private Instant reviewedAt;

    @Column(name = "reviewed_by")
    private Long reviewedById;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;
}
