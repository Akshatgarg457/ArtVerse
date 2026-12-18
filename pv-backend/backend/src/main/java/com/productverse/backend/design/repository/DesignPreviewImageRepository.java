package com.productverse.backend.design.repository;

import com.productverse.backend.design.entity.DesignPreviewImage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DesignPreviewImageRepository extends JpaRepository<DesignPreviewImage, Long> {
    Optional<DesignPreviewImage> findByDesignIdAndSide(Long designId, String side);
    Optional<DesignPreviewImage> findByToken(String token);
}
