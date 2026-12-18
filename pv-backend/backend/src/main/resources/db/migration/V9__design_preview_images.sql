ALTER TABLE designs
    MODIFY COLUMN front_artwork_json MEDIUMTEXT,
    MODIFY COLUMN back_artwork_json MEDIUMTEXT;

CREATE TABLE design_preview_images (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    design_id BIGINT UNSIGNED NOT NULL,
    side VARCHAR(5) NOT NULL,
    token CHAR(36) NOT NULL,
    content_type VARCHAR(30) NOT NULL,
    image_data MEDIUMBLOB NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_design_preview_side (design_id, side),
    UNIQUE KEY uk_design_preview_token (token),
    CONSTRAINT fk_design_preview_design FOREIGN KEY (design_id) REFERENCES designs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
