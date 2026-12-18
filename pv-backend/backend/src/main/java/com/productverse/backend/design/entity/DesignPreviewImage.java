package com.productverse.backend.design.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "design_preview_images")
@Getter @Setter
public class DesignPreviewImage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "design_id", nullable = false)
    private Design design;

    @Column(nullable = false, length = 5)
    private String side;

    @Column(nullable = false, unique = true, length = 36)
    private String token;

    @Column(name = "content_type", nullable = false, length = 30)
    private String contentType;

    @Lob
    @Column(name = "image_data", nullable = false, columnDefinition = "MEDIUMBLOB")
    private byte[] imageData;
}
