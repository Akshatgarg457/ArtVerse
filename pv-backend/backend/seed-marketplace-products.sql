-- ProductVerse — seed additional marketplace products (dev/demo data)
-- Run against the `productverse` schema (Workbench: File > Open SQL Script, then execute).
-- Brand id 4 = "Orbit Wear" (APPROVED), categories: 1=T-Shirt, 2=Hoodie, 3=Watch.
-- Safe to re-run: each product/variant is inserted only if its SKU does not exist.

INSERT INTO products (name, sku, description, slug, base_price, currency, status, category_id, brand_id, thumbnail_url, rejection_reason, submitted_at, reviewed_at, reviewed_by, supported_fits, supported_colors, supported_sleeve_types, customizable, created_at, updated_at)
SELECT 'Orbit Essential Hoodie', 'ORBIT-HOODIE-001', 'Mid-weight fleece hoodie with a relaxed fit, kangaroo pocket and durable double-stitched seams — a daily layer made for custom prints.', 'orbit-essential-hoodie', 1899.00, 'INR', 'PUBLISHED', 2, 4, 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800', NULL, NOW(6), NOW(6), NULL, 'Regular,Oversized', 'Black,Heather Grey', 'Full Sleeve', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'ORBIT-HOODIE-001');

INSERT INTO products (name, sku, description, slug, base_price, currency, status, category_id, brand_id, thumbnail_url, rejection_reason, submitted_at, reviewed_at, reviewed_by, supported_fits, supported_colors, supported_sleeve_types, customizable, created_at, updated_at)
SELECT 'Orbit Classic Leather Watch', 'ORBIT-WATCH-001', 'Minimal quartz watch with a genuine leather strap and a brushed steel case. The clean face is ready for your custom design.', 'orbit-classic-leather-watch', 3499.00, 'INR', 'PUBLISHED', 3, 4, 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800', NULL, NOW(6), NOW(6), NULL, 'Regular', 'Brown', '', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'ORBIT-WATCH-001');

INSERT INTO products (name, sku, description, slug, base_price, currency, status, category_id, brand_id, thumbnail_url, rejection_reason, submitted_at, reviewed_at, reviewed_by, supported_fits, supported_colors, supported_sleeve_types, customizable, created_at, updated_at)
SELECT 'Orbit Graphic Print Tee', 'ORBIT-TEE-002', 'Soft bio-washed cotton tee with a boxy print area — the canvas for bold community artwork and one-of-one drops.', 'orbit-graphic-print-tee', 999.00, 'INR', 'PUBLISHED', 1, 4, 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800', NULL, NOW(6), NOW(6), NULL, 'Regular,Slim', 'White', 'Half Sleeve', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'ORBIT-TEE-002');

INSERT INTO products (name, sku, description, slug, base_price, currency, status, category_id, brand_id, thumbnail_url, rejection_reason, submitted_at, reviewed_at, reviewed_by, supported_fits, supported_colors, supported_sleeve_types, customizable, created_at, updated_at)
SELECT 'Orbit Oversized Street Tee', 'ORBIT-TEE-003', 'Heavy 240 GSM oversized tee with dropped shoulders and a streetwear cut, made to carry large back prints.', 'orbit-oversized-street-tee', 1199.00, 'INR', 'PUBLISHED', 1, 4, 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800', NULL, NOW(6), NOW(6), NULL, 'Oversized', 'Black,White', 'Half Sleeve', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'ORBIT-TEE-003');

INSERT INTO products (name, sku, description, slug, base_price, currency, status, category_id, brand_id, thumbnail_url, rejection_reason, submitted_at, reviewed_at, reviewed_by, supported_fits, supported_colors, supported_sleeve_types, customizable, created_at, updated_at)
SELECT 'Orbit Zip-Up Hoodie', 'ORBIT-HOODIE-002', 'Full-zip fleece hoodie with ribbed cuffs, tonal drawstrings and a split kangaroo pocket — premium comfort for custom embroidery and prints.', 'orbit-zip-up-hoodie', 2199.00, 'INR', 'PUBLISHED', 2, 4, 'https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?w=800', NULL, NOW(6), NOW(6), NULL, 'Regular', 'Navy', 'Full Sleeve', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'ORBIT-HOODIE-002');

INSERT INTO products (name, sku, description, slug, base_price, currency, status, category_id, brand_id, thumbnail_url, rejection_reason, submitted_at, reviewed_at, reviewed_by, supported_fits, supported_colors, supported_sleeve_types, customizable, created_at, updated_at)
SELECT 'Orbit Sport Chronograph', 'ORBIT-WATCH-002', 'Sporty chronograph with a stainless bracelet, luminous hands and a dial designed for custom artwork.', 'orbit-sport-chronograph', 4299.00, 'INR', 'PUBLISHED', 3, 4, 'https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=800', NULL, NOW(6), NOW(6), NULL, 'Regular', 'Black,Silver', '', 1, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'ORBIT-WATCH-002');

-- Variants (SKU-uniqueness guarded; references product by SKU lookup)
INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-HOODIE-001-M-BLK', 'M', 'Black', 'Regular', 'Full Sleeve', NULL, 30, 1, NULL FROM products p WHERE p.sku = 'ORBIT-HOODIE-001' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-HOODIE-001-M-BLK');
INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-HOODIE-001-L-GRY', 'L', 'Heather Grey', 'Oversized', 'Full Sleeve', NULL, 22, 1, NULL FROM products p WHERE p.sku = 'ORBIT-HOODIE-001' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-HOODIE-001-L-GRY');

INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-WATCH-001-STD-BRN', 'Standard', 'Brown', 'Regular', '', NULL, 15, 1, NULL FROM products p WHERE p.sku = 'ORBIT-WATCH-001' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-WATCH-001-STD-BRN');

INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-TEE-002-S-WHT', 'S', 'White', 'Slim', 'Half Sleeve', NULL, 40, 1, NULL FROM products p WHERE p.sku = 'ORBIT-TEE-002' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-TEE-002-S-WHT');
INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-TEE-002-M-WHT', 'M', 'White', 'Regular', 'Half Sleeve', NULL, 55, 1, NULL FROM products p WHERE p.sku = 'ORBIT-TEE-002' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-TEE-002-M-WHT');
INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-TEE-002-L-WHT', 'L', 'White', 'Regular', 'Half Sleeve', NULL, 38, 1, NULL FROM products p WHERE p.sku = 'ORBIT-TEE-002' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-TEE-002-L-WHT');

INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-TEE-003-M-BLK', 'M', 'Black', 'Oversized', 'Half Sleeve', NULL, 26, 1, NULL FROM products p WHERE p.sku = 'ORBIT-TEE-003' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-TEE-003-M-BLK');
INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-TEE-003-L-WHT', 'L', 'White', 'Oversized', 'Half Sleeve', NULL, 20, 1, NULL FROM products p WHERE p.sku = 'ORBIT-TEE-003' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-TEE-003-L-WHT');

INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-HOODIE-002-M-NVY', 'M', 'Navy', 'Regular', 'Full Sleeve', NULL, 18, 1, NULL FROM products p WHERE p.sku = 'ORBIT-HOODIE-002' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-HOODIE-002-M-NVY');
INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-HOODIE-002-L-NVY', 'L', 'Navy', 'Regular', 'Full Sleeve', 2299.00, 14, 1, NULL FROM products p WHERE p.sku = 'ORBIT-HOODIE-002' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-HOODIE-002-L-NVY');

INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-WATCH-002-STD-BLK', 'Standard', 'Black', 'Regular', '', NULL, 12, 1, NULL FROM products p WHERE p.sku = 'ORBIT-WATCH-002' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-WATCH-002-STD-BLK');
INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-WATCH-002-STD-SLV', 'Standard', 'Silver', 'Regular', '', 4499.00, 9, 1, NULL FROM products p WHERE p.sku = 'ORBIT-WATCH-002' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-WATCH-002-STD-SLV');
