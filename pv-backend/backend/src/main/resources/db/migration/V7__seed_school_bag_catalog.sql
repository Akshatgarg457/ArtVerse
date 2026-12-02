-- ============================================================
-- ProductVerse — V7: School Bag category + catalog
-- Adds the fourth spec category (T-shirt, Hoodie, Watch, School Bag)
-- together with two purchasable, customizable school bags.
-- ============================================================

INSERT INTO categories (name, slug, description, active, display_order)
SELECT 'School Bag', 'school-bag', 'Customizable school bags built for students', 1, 4
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'school-bag');

-- ── School bag products ───────────────────────────────────
INSERT INTO products (
    name, sku, description, slug, base_price, currency, status,
    category_id, brand_id, thumbnail_url,
    supported_fits, supported_colors, supported_sleeve_types,
    customizable, submitted_at, reviewed_at, created_at, updated_at
)
SELECT
    'Campus Classic School Bag',
    'ORBIT-SCHOOLBAG-001',
    'Classic school backpack with a padded 15-inch laptop sleeve, two main compartments, side bottle pockets and reinforced shoulder straps built for daily school runs.',
    'campus-classic-school-bag',
    1299.00,
    'INR',
    'PUBLISHED',
    (SELECT id FROM categories WHERE slug = 'school-bag' LIMIT 1),
    (SELECT id FROM users WHERE role = 'BRAND' AND display_name = 'Orbit Wear' LIMIT 1),
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800',
    'Standard',
    'Navy,Black',
    '',
    1,
    NOW(6), NOW(6), NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'ORBIT-SCHOOLBAG-001');

INSERT INTO products (
    name, sku, description, slug, base_price, currency, status,
    category_id, brand_id, thumbnail_url,
    supported_fits, supported_colors, supported_sleeve_types,
    customizable, submitted_at, reviewed_at, created_at, updated_at
)
SELECT
    'ErgoLite School Backpack',
    'ORBIT-SCHOOLBAG-002',
    'Lightweight ergonomic school backpack with breathable padded back panels, a sternum strap, reflective safety strips and a large front print panel for custom artwork.',
    'ergolite-school-backpack',
    1699.00,
    'INR',
    'PUBLISHED',
    (SELECT id FROM categories WHERE slug = 'school-bag' LIMIT 1),
    (SELECT id FROM users WHERE role = 'BRAND' AND display_name = 'Orbit Wear' LIMIT 1),
    'https://images.unsplash.com/photo-1581605405669-fcdf81165afa?w=800',
    'Standard',
    'Grey,Blue',
    '',
    1,
    NOW(6), NOW(6), NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'ORBIT-SCHOOLBAG-002');

-- ── Variants ──────────────────────────────────────────────
INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-SCHOOLBAG-001-STD-NVY', 'Standard', 'Navy', 'Standard', '', NULL, 24, 1, NULL
FROM products p
WHERE p.sku = 'ORBIT-SCHOOLBAG-001'
  AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-SCHOOLBAG-001-STD-NVY');

INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-SCHOOLBAG-001-STD-BLK', 'Standard', 'Black', 'Standard', '', NULL, 18, 1, NULL
FROM products p
WHERE p.sku = 'ORBIT-SCHOOLBAG-001'
  AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-SCHOOLBAG-001-STD-BLK');

INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-SCHOOLBAG-002-STD-GRY', 'Standard', 'Grey', 'Standard', '', NULL, 20, 1, NULL
FROM products p
WHERE p.sku = 'ORBIT-SCHOOLBAG-002'
  AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-SCHOOLBAG-002-STD-GRY');

INSERT INTO product_variants (product_id, sku, size, color, fit, sleeve_type, price_override, stock_quantity, available, image_url)
SELECT p.id, 'ORBIT-SCHOOLBAG-002-STD-BLU', 'Standard', 'Blue', 'Standard', '', NULL, 16, 1, NULL
FROM products p
WHERE p.sku = 'ORBIT-SCHOOLBAG-002'
  AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.sku = 'ORBIT-SCHOOLBAG-002-STD-BLU');
