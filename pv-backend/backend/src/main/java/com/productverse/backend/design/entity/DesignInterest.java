package com.productverse.backend.design.entity;

import com.productverse.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "design_interests", uniqueConstraints =
        @UniqueConstraint(name = "uk_design_interest_brand", columnNames = {"design_id", "brand_id"}))
@Getter @Setter @NoArgsConstructor
public class DesignInterest {
    public enum Status { INTERESTED, TERMS_PROPOSED, DECLINED }
    public enum LicenseType { EXCLUSIVE, NON_EXCLUSIVE }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "design_id", nullable = false)
    private Design design;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_id", nullable = false)
    private User brand;

    @Column(nullable = false, length = 1000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status = Status.INTERESTED;

    @Enumerated(EnumType.STRING)
    @Column(length = 24)
    private LicenseType licenseType;

    @Column(precision = 12, scale = 2)
    private BigDecimal askingPrice;

    @CreationTimestamp @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp @Column(nullable = false)
    private Instant updatedAt;
}
