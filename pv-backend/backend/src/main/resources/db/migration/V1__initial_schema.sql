-- ============================================================
-- ProductVerse — Initial Schema
-- V1__initial_schema.sql
-- All timestamps in UTC. All monetary values DECIMAL(12,2).
-- ============================================================

-- ── Users ──────────────────────────────────────────────────
CREATE TABLE users (
    id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    email            VARCHAR(255)    NOT NULL,
    password_hash    VARCHAR(255)    NOT NULL,
    display_name     VARCHAR(100)    NOT NULL,
    avatar_url       VARCHAR(500),
    profile_description VARCHAR(1000),
    role             ENUM('CUSTOMER','BRAND','ADMIN') NOT NULL DEFAULT 'CUSTOMER',
    status           ENUM('PENDING_VERIFICATION','ACTIVE','SUSPENDED','DISABLED') NOT NULL DEFAULT 'ACTIVE',
    created_at       DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at       DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Categories ─────────────────────────────────────────────
CREATE TABLE categories (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name          VARCHAR(100)    NOT NULL,
    slug          VARCHAR(255),
    description   VARCHAR(500),
    image_url     VARCHAR(500),
    parent_id     BIGINT UNSIGNED,
    active        TINYINT(1)      NOT NULL DEFAULT 1,
    display_order INT,
    created_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_categories_name (name),
    CONSTRAINT fk_category_parent FOREIGN KEY (parent_id) REFERENCES categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Products ───────────────────────────────────────────────
CREATE TABLE products (
    id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name                  VARCHAR(255)    NOT NULL,
    sku                   VARCHAR(100)    NOT NULL,
    description           TEXT,
    slug                  VARCHAR(255),
    base_price            DECIMAL(12,2)   NOT NULL,
    currency              VARCHAR(10)     NOT NULL DEFAULT 'INR',
    status                ENUM('DRAFT','ACTIVE','INACTIVE') NOT NULL DEFAULT 'DRAFT',
    category_id           BIGINT UNSIGNED,
    brand_id              BIGINT UNSIGNED,
    thumbnail_url         VARCHAR(500),
    supported_fits        TEXT,
    supported_colors      TEXT,
    supported_sleeve_types TEXT,
    customizable          TINYINT(1)      NOT NULL DEFAULT 0,
    created_at            DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_products_sku (sku),
    INDEX idx_products_status (status),
    INDEX idx_products_category (category_id),
    INDEX idx_products_brand (brand_id),
    CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
    CONSTRAINT fk_product_brand    FOREIGN KEY (brand_id)    REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Product Variants ───────────────────────────────────────
CREATE TABLE product_variants (
    id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    product_id     BIGINT UNSIGNED NOT NULL,
    sku            VARCHAR(100)    NOT NULL,
    size           VARCHAR(50),
    color          VARCHAR(50),
    fit            VARCHAR(50),
    sleeve_type    VARCHAR(50),
    price_override DECIMAL(12,2),
    stock_quantity INT             NOT NULL DEFAULT 0,
    available      TINYINT(1)      NOT NULL DEFAULT 1,
    image_url      VARCHAR(500),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_variant_sku (sku),
    INDEX idx_variants_product (product_id),
    CONSTRAINT fk_variant_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Product Images ─────────────────────────────────────────
CREATE TABLE product_images (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    product_id    BIGINT UNSIGNED NOT NULL,
    image_url     VARCHAR(500)    NOT NULL,
    alt_text      VARCHAR(255),
    display_order INT,
    `primary`     TINYINT(1)      NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    INDEX idx_product_images_product (product_id),
    CONSTRAINT fk_product_image_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Designs ────────────────────────────────────────────────
CREATE TABLE designs (
    id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    owner_id              BIGINT UNSIGNED NOT NULL,
    name                  VARCHAR(255)    NOT NULL,
    description           VARCHAR(1000),
    product_id            BIGINT UNSIGNED,
    variant_id            BIGINT UNSIGNED,
    selected_color        VARCHAR(50),
    selected_size         VARCHAR(50),
    selected_fit          VARCHAR(50),
    selected_sleeve_type  VARCHAR(50),
    front_artwork_json    TEXT,
    back_artwork_json     TEXT,
    editor_state_json     MEDIUMTEXT,
    front_preview_url     VARCHAR(500),
    back_preview_url      VARCHAR(500),
    status                ENUM('DRAFT','PUBLISHED','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    original_design_id    BIGINT UNSIGNED,
    remixed_from_user_id  BIGINT UNSIGNED,
    created_at            DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_designs_owner (owner_id),
    INDEX idx_designs_status (status),
    INDEX idx_designs_product (product_id),
    INDEX idx_designs_original (original_design_id),
    CONSTRAINT fk_design_owner          FOREIGN KEY (owner_id)             REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_design_product        FOREIGN KEY (product_id)           REFERENCES products (id) ON DELETE SET NULL,
    CONSTRAINT fk_design_variant        FOREIGN KEY (variant_id)           REFERENCES product_variants (id) ON DELETE SET NULL,
    CONSTRAINT fk_design_original       FOREIGN KEY (original_design_id)   REFERENCES designs (id) ON DELETE SET NULL,
    CONSTRAINT fk_design_remixed_user   FOREIGN KEY (remixed_from_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Design Likes ───────────────────────────────────────────
CREATE TABLE design_likes (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    design_id  BIGINT UNSIGNED NOT NULL,
    user_id    BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_design_like_user (design_id, user_id),
    CONSTRAINT fk_like_design FOREIGN KEY (design_id) REFERENCES designs (id) ON DELETE CASCADE,
    CONSTRAINT fk_like_user   FOREIGN KEY (user_id)   REFERENCES users (id)   ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Design Comments ────────────────────────────────────────
CREATE TABLE design_comments (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    design_id  BIGINT UNSIGNED NOT NULL,
    user_id    BIGINT UNSIGNED NOT NULL,
    content    VARCHAR(2000)   NOT NULL,
    deleted    TINYINT(1)      NOT NULL DEFAULT 0,
    created_at DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_comments_design (design_id),
    INDEX idx_comments_user (user_id),
    CONSTRAINT fk_comment_design FOREIGN KEY (design_id) REFERENCES designs (id) ON DELETE CASCADE,
    CONSTRAINT fk_comment_user   FOREIGN KEY (user_id)   REFERENCES users (id)   ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Carts ──────────────────────────────────────────────────
CREATE TABLE carts (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id    BIGINT UNSIGNED NOT NULL,
    updated_at DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_cart_user (user_id),
    CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Cart Items ─────────────────────────────────────────────
CREATE TABLE cart_items (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    cart_id     BIGINT UNSIGNED NOT NULL,
    product_id  BIGINT UNSIGNED NOT NULL,
    variant_id  BIGINT UNSIGNED NOT NULL,
    design_id   BIGINT UNSIGNED,
    quantity    INT             NOT NULL,
    unit_price  DECIMAL(12,2)  NOT NULL,
    added_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_cart_items_cart (cart_id),
    INDEX idx_cart_items_variant (variant_id),
    CONSTRAINT fk_cart_item_cart    FOREIGN KEY (cart_id)   REFERENCES carts (id)            ON DELETE CASCADE,
    CONSTRAINT fk_cart_item_product FOREIGN KEY (product_id) REFERENCES products (id),
    CONSTRAINT fk_cart_item_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id),
    CONSTRAINT fk_cart_item_design  FOREIGN KEY (design_id)  REFERENCES designs (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Orders ─────────────────────────────────────────────────
CREATE TABLE orders (
    id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_number         VARCHAR(50)     NOT NULL,
    user_id              BIGINT UNSIGNED NOT NULL,
    status               ENUM('PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','REFUNDED') NOT NULL DEFAULT 'PENDING',
    subtotal             DECIMAL(12,2)   NOT NULL,
    shipping_charge      DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
    tax_amount           DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
    discount_amount      DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
    total_amount         DECIMAL(12,2)   NOT NULL,
    currency             VARCHAR(10)     NOT NULL DEFAULT 'INR',
    shipping_name        VARCHAR(255),
    shipping_address_line1 VARCHAR(500),
    shipping_address_line2 VARCHAR(255),
    shipping_city        VARCHAR(100),
    shipping_state       VARCHAR(100),
    shipping_pincode     VARCHAR(20),
    shipping_country     VARCHAR(100),
    shipping_phone       VARCHAR(20),
    notes                VARCHAR(500),
    cancellation_reason  VARCHAR(500),
    created_at           DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at           DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_order_number (order_number),
    INDEX idx_orders_user (user_id),
    INDEX idx_orders_status (status),
    CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Order Items ────────────────────────────────────────────
CREATE TABLE order_items (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id      BIGINT UNSIGNED NOT NULL,
    product_id    BIGINT UNSIGNED NOT NULL,
    product_name  VARCHAR(255)    NOT NULL,
    product_sku   VARCHAR(100)    NOT NULL,
    variant_id    BIGINT UNSIGNED NOT NULL,
    variant_sku   VARCHAR(100)    NOT NULL,
    size          VARCHAR(50),
    color         VARCHAR(50),
    fit           VARCHAR(50),
    sleeve_type   VARCHAR(50),
    design_id     BIGINT UNSIGNED,
    design_name   VARCHAR(255),
    quantity      INT             NOT NULL,
    unit_price    DECIMAL(12,2)   NOT NULL,
    line_total    DECIMAL(12,2)   NOT NULL,
    thumbnail_url VARCHAR(500),
    PRIMARY KEY (id),
    INDEX idx_order_items_order (order_id),
    CONSTRAINT fk_order_item_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Payments ───────────────────────────────────────────────
CREATE TABLE payments (
    id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id              BIGINT UNSIGNED NOT NULL,
    provider              VARCHAR(50)     NOT NULL,
    provider_reference    VARCHAR(255),
    provider_checkout_url VARCHAR(500),
    provider_payment_id   VARCHAR(255),
    status                ENUM('CREATED','PENDING','PAID','FAILED','REFUNDED','PARTIALLY_REFUNDED') NOT NULL DEFAULT 'CREATED',
    amount                DECIMAL(12,2)   NOT NULL,
    currency              VARCHAR(10)     NOT NULL DEFAULT 'INR',
    webhook_event_id      VARCHAR(255),
    failure_reason        TEXT,
    created_at            DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_payments_order (order_id),
    INDEX idx_payments_provider_ref (provider_reference),
    CONSTRAINT fk_payment_order FOREIGN KEY (order_id) REFERENCES orders (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Reviews ────────────────────────────────────────────────
CREATE TABLE reviews (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    product_id BIGINT UNSIGNED NOT NULL,
    user_id    BIGINT UNSIGNED NOT NULL,
    rating     TINYINT         NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title      VARCHAR(255),
    body       TEXT,
    deleted    TINYINT(1)      NOT NULL DEFAULT 0,
    verified   TINYINT(1)      NOT NULL DEFAULT 0,
    created_at DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE INDEX uq_review_user_product (user_id, product_id),
    INDEX idx_reviews_product (product_id),
    INDEX idx_reviews_user (user_id),
    CONSTRAINT fk_review_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_review_user    FOREIGN KEY (user_id)    REFERENCES users (id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
