CREATE TABLE design_interests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    design_id BIGINT UNSIGNED NOT NULL,
    brand_id BIGINT UNSIGNED NOT NULL,
    message VARCHAR(1000) NOT NULL,
    status VARCHAR(24) NOT NULL,
    license_type VARCHAR(24),
    asking_price DECIMAL(12,2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_design_interest_brand (design_id, brand_id),
    KEY idx_design_interests_brand (brand_id),
    CONSTRAINT fk_design_interest_design FOREIGN KEY (design_id) REFERENCES designs (id) ON DELETE CASCADE,
    CONSTRAINT fk_design_interest_brand FOREIGN KEY (brand_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
