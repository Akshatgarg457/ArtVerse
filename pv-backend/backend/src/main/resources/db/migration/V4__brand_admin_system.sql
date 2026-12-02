-- ============================================================
-- ProductVerse — Brand & Admin System
-- V4__brand_admin_system.sql
-- ============================================================

-- ── Brand profiles / applications ──────────────────────────
CREATE TABLE brand_profiles (
    id                         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id                    BIGINT UNSIGNED NOT NULL,
    brand_name                 VARCHAR(150)    NOT NULL,
    owner_name                 VARCHAR(150)    NOT NULL,
    business_email             VARCHAR(255)    NOT NULL,
    contact_number             VARCHAR(30),
    description                TEXT,
    logo_url                   VARCHAR(500),
    cover_image_url            VARCHAR(500),
    website_url                VARCHAR(500),
    business_address           VARCHAR(1000),
    business_registration_info VARCHAR(500),
    brand_category             VARCHAR(100),
    social_links               VARCHAR(1000),
    status                     ENUM('DRAFT','PENDING','UNDER_REVIEW','APPROVED','REJECTED','SUSPENDED') NOT NULL DEFAULT 'PENDING',
    rejection_reason           VARCHAR(1000),
    submitted_at               DATETIME(6),
    reviewed_at                DATETIME(6),
    reviewed_by                BIGINT UNSIGNED,
    created_at                 DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at                 DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_brand_user (user_id),
    UNIQUE INDEX uq_brand_name (brand_name),
    INDEX idx_brand_status (status),
    CONSTRAINT fk_brand_user     FOREIGN KEY (user_id)     REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_brand_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE brand_status_history (
    id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    brand_profile_id BIGINT UNSIGNED NOT NULL,
    from_status      VARCHAR(30),
    to_status        VARCHAR(30)     NOT NULL,
    reason           VARCHAR(1000),
    actor_id         BIGINT UNSIGNED,
    created_at       DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_brand_history_brand (brand_profile_id),
    CONSTRAINT fk_brand_history_brand FOREIGN KEY (brand_profile_id) REFERENCES brand_profiles (id) ON DELETE CASCADE,
    CONSTRAINT fk_brand_history_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Product approval workflow ──────────────────────────────
ALTER TABLE products
    MODIFY COLUMN status ENUM('DRAFT','ACTIVE','INACTIVE','PENDING_APPROVAL','APPROVED','REJECTED','PUBLISHED','UNPUBLISHED','SUSPENDED')
        NOT NULL DEFAULT 'DRAFT';

UPDATE products SET status = 'PUBLISHED'   WHERE status = 'ACTIVE';
UPDATE products SET status = 'UNPUBLISHED' WHERE status = 'INACTIVE';

ALTER TABLE products
    MODIFY COLUMN status ENUM('DRAFT','PENDING_APPROVAL','APPROVED','REJECTED','PUBLISHED','UNPUBLISHED','SUSPENDED')
        NOT NULL DEFAULT 'DRAFT',
    ADD COLUMN rejection_reason TEXT,
    ADD COLUMN submitted_at     DATETIME(6),
    ADD COLUMN reviewed_at      DATETIME(6),
    ADD COLUMN reviewed_by      BIGINT UNSIGNED,
    ADD CONSTRAINT fk_product_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE product_approval_history (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    product_id  BIGINT UNSIGNED NOT NULL,
    action      VARCHAR(50)     NOT NULL,
    from_status VARCHAR(30),
    to_status   VARCHAR(30),
    reason      TEXT,
    actor_id    BIGINT UNSIGNED,
    created_at  DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_product_history_product (product_id),
    CONSTRAINT fk_product_history_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_product_history_actor   FOREIGN KEY (actor_id)   REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Brand-level order item fulfilment ──────────────────────
ALTER TABLE order_items
    ADD COLUMN brand_id          BIGINT UNSIGNED,
    ADD COLUMN fulfilment_status ENUM('PENDING','PROCESSING','SHIPPED','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PENDING',
    ADD COLUMN tracking_number   VARCHAR(100),
    ADD COLUMN carrier           VARCHAR(100),
    ADD COLUMN shipped_at        DATETIME(6),
    ADD COLUMN delivered_at      DATETIME(6),
    ADD INDEX idx_order_items_brand (brand_id),
    ADD CONSTRAINT fk_order_item_brand FOREIGN KEY (brand_id) REFERENCES users (id) ON DELETE SET NULL;

UPDATE order_items oi
    JOIN products p ON p.id = oi.product_id
    SET oi.brand_id = p.brand_id
    WHERE oi.brand_id IS NULL;

-- ── Review replies ─────────────────────────────────────────
ALTER TABLE reviews
    ADD COLUMN brand_reply     VARCHAR(2000),
    ADD COLUMN brand_replied_at DATETIME(6);

-- ── Notifications ──────────────────────────────────────────
CREATE TABLE notifications (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id    BIGINT UNSIGNED NOT NULL,
    type       VARCHAR(50)     NOT NULL,
    title      VARCHAR(255)    NOT NULL,
    message    VARCHAR(1000)   NOT NULL,
    link       VARCHAR(500),
    read_flag  TINYINT(1)      NOT NULL DEFAULT 0,
    created_at DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_notifications_user (user_id),
    INDEX idx_notifications_unread (user_id, read_flag),
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Audit log ──────────────────────────────────────────────
CREATE TABLE audit_logs (
    id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    actor_id     BIGINT UNSIGNED,
    actor_email  VARCHAR(255),
    action       VARCHAR(100)    NOT NULL,
    entity_type  VARCHAR(50)     NOT NULL,
    entity_id    BIGINT UNSIGNED,
    details      TEXT,
    created_at   DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_audit_entity (entity_type, entity_id),
    INDEX idx_audit_created (created_at),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Platform settings ──────────────────────────────────────
CREATE TABLE platform_settings (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    setting_key   VARCHAR(100)    NOT NULL,
    setting_value VARCHAR(1000)   NOT NULL,
    description   VARCHAR(500),
    updated_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_setting_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO platform_settings (setting_key, setting_value, description) VALUES
    ('commission.percent', '10', 'Platform commission applied to brand gross sales (%)'),
    ('product.approval.required', 'true', 'Products require admin approval before they can be published'),
    ('inventory.low_stock_threshold', '5', 'Stock quantity at or below which a low-stock notification is raised'),
    ('marketplace.policy', 'standard', 'Active marketplace policy profile');

-- ── Reports & moderation ───────────────────────────────────
CREATE TABLE content_reports (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    reporter_id     BIGINT UNSIGNED NOT NULL,
    content_type    ENUM('DESIGN','COMMENT','USER','REVIEW') NOT NULL,
    content_id      BIGINT UNSIGNED NOT NULL,
    reason          VARCHAR(100)    NOT NULL,
    details         VARCHAR(1000),
    status          ENUM('OPEN','DISMISSED','ACTIONED') NOT NULL DEFAULT 'OPEN',
    resolution_note VARCHAR(1000),
    reviewed_by     BIGINT UNSIGNED,
    reviewed_at     DATETIME(6),
    created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_reports_status (status),
    INDEX idx_reports_content (content_type, content_id),
    CONSTRAINT fk_report_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_report_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE moderation_actions (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    report_id   BIGINT UNSIGNED,
    admin_id    BIGINT UNSIGNED NOT NULL,
    action      VARCHAR(50)     NOT NULL,
    target_type VARCHAR(50)     NOT NULL,
    target_id   BIGINT UNSIGNED,
    note        VARCHAR(1000),
    created_at  DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_moderation_report (report_id),
    CONSTRAINT fk_moderation_report FOREIGN KEY (report_id) REFERENCES content_reports (id) ON DELETE SET NULL,
    CONSTRAINT fk_moderation_admin  FOREIGN KEY (admin_id)  REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
