-- ============================================================
-- ProductVerse — V2: Seed Product Categories
-- Only the three purchasable categories required by the spec.
-- School Bag is NOT added here — it has no purchasable catalog product yet.
-- ============================================================

INSERT INTO categories (name, slug, description, active, display_order)
VALUES
    ('T-Shirt',  't-shirt', 'Customizable t-shirts in multiple fits and sleeve styles', 1, 1),
    ('Hoodie',   'hoodie',  'Customizable hoodies with premium comfort',                1, 2),
    ('Watch',    'watch',   'Customizable watches with unique face designs',             1, 3);
