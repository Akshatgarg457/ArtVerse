-- ============================================================
-- ProductVerse — V8: Seed community designs
-- Publishes demo designs for existing customers and products,
-- then seeds likes, comments and a couple of remix drafts so
-- the community feed is populated on a fresh environment.
-- Safe to re-run: every statement is guarded by NOT EXISTS.
-- ============================================================

-- ── Published designs ──────────────────────────────────────
INSERT INTO designs (
    owner_id, name, description, product_id,
    selected_color, selected_size,
    front_artwork_json, editor_state_json, front_preview_url,
    status, created_at, updated_at
)
SELECT
    u.id,
    seed.design_name,
    CONCAT('Shared from the ProductVerse studio. ', seed.design_description),
    p.id,
    seed.selected_color,
    seed.selected_size,
    JSON_OBJECT(
        'version', '1.0',
        'background', '#ffffff',
        'objects', JSON_ARRAY(
            JSON_OBJECT(
                'type', 'image',
                'src', p.thumbnail_url,
                'left', 120,
                'top', 120,
                'scaleX', 1,
                'scaleY', 1
            )
        )
    ),
    JSON_OBJECT(
        'version', '1.0',
        'background', '#ffffff',
        'objects', JSON_ARRAY(
            JSON_OBJECT(
                'type', 'image',
                'src', p.thumbnail_url,
                'left', 120,
                'top', 120,
                'scaleX', 1,
                'scaleY', 1
            )
        )
    ),
    p.thumbnail_url,
    'PUBLISHED',
    NOW(6) - INTERVAL seed.days_ago DAY,
    NOW(6) - INTERVAL seed.days_ago DAY
FROM (
    SELECT 1 AS idx, 'Midnight Bloom' AS design_name,
           'Hand-drawn florals in deep ink tones, made for everyday wear.' AS design_description,
           'Black' AS selected_color, 'M' AS selected_size, 9 AS days_ago
    UNION ALL
    SELECT 2, 'Retro Sunset',
           'Warm gradient artwork inspired by late-summer evenings.',
           'White', 'L', 7
    UNION ALL
    SELECT 3, 'Neon Circuit',
           'Tech-inspired line art with a glowing edge-to-edge print.',
           'Navy', 'M', 5
    UNION ALL
    SELECT 4, 'Mountain Trail',
           'Minimal outdoor illustration for people who live outside.',
           'Grey', 'L', 3
    UNION ALL
    SELECT 5, 'Studio Monogram',
           'Clean typographic monogram with a premium stitched look.',
           'Black', 'S', 2
    UNION ALL
    SELECT 6, 'Paper Planes',
           'Playful sketch-style artwork that travels from front to back.',
           'Blue', 'M', 1
) AS seed
JOIN (
    SELECT COUNT(*) AS cnt FROM users WHERE role = 'CUSTOMER' AND status = 'ACTIVE'
) AS customer_count
JOIN (
    SELECT COUNT(*) AS cnt FROM products WHERE status = 'PUBLISHED'
) AS product_count
JOIN (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
    FROM users
    WHERE role = 'CUSTOMER' AND status = 'ACTIVE'
) AS u ON u.rn = 1 + MOD(seed.idx - 1, customer_count.cnt)
JOIN (
    SELECT id, thumbnail_url, ROW_NUMBER() OVER (ORDER BY id) AS rn
    FROM products
    WHERE status = 'PUBLISHED'
) AS p ON p.rn = 1 + MOD(seed.idx - 1, product_count.cnt)
WHERE customer_count.cnt > 0
  AND product_count.cnt > 0
  AND NOT EXISTS (
      SELECT 1 FROM designs d
      WHERE d.status = 'PUBLISHED'
        AND d.description LIKE 'Shared from the ProductVerse studio.%'
  );

-- ── Likes from other customers ─────────────────────────────
INSERT INTO design_likes (design_id, user_id, created_at)
SELECT
    d.id,
    u.id,
    NOW(6) - INTERVAL (u.rn * 4) HOUR
FROM designs d
JOIN (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
    FROM users
    WHERE role = 'CUSTOMER' AND status = 'ACTIVE'
) AS u ON u.id <> d.owner_id AND u.rn <= 5
WHERE d.status = 'PUBLISHED'
  AND d.description LIKE 'Shared from the ProductVerse studio.%'
  AND NOT EXISTS (
      SELECT 1 FROM design_likes l
      WHERE l.design_id = d.id AND l.user_id = u.id
  );

-- ── Comments from other customers ──────────────────────────
INSERT INTO design_comments (design_id, user_id, content, created_at, updated_at)
SELECT
    d.id,
    u.id,
    CASE MOD(u.rn, 3)
        WHEN 0 THEN 'Love the colour blocking here — I would wear this every day.'
        WHEN 1 THEN 'The print placement is spot on. Saving this one!'
        ELSE 'Great concept. Recreating this for my own drop.'
    END,
    NOW(6) - INTERVAL (u.rn * 2) HOUR,
    NOW(6) - INTERVAL (u.rn * 2) HOUR
FROM designs d
JOIN (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn
    FROM users
    WHERE role = 'CUSTOMER' AND status = 'ACTIVE'
) AS u ON u.id <> d.owner_id AND u.rn <= 3
WHERE d.status = 'PUBLISHED'
  AND d.description LIKE 'Shared from the ProductVerse studio.%'
  AND NOT EXISTS (
      SELECT 1 FROM design_comments c
      WHERE c.design_id = d.id AND c.user_id = u.id AND c.deleted = 0
  );

-- ── Remix drafts (drive the remix counter) ─────────────────
INSERT INTO designs (
    owner_id, name, description, product_id, variant_id,
    selected_color, selected_size, selected_fit, selected_sleeve_type,
    front_artwork_json, back_artwork_json, editor_state_json,
    front_preview_url, back_preview_url,
    status, original_design_id, remixed_from_user_id, created_at, updated_at
)
SELECT
    remixer.id,
    CONCAT(d.name, ' (Remix)'),
    d.description,
    d.product_id,
    d.variant_id,
    d.selected_color,
    d.selected_size,
    d.selected_fit,
    d.selected_sleeve_type,
    d.front_artwork_json,
    d.back_artwork_json,
    d.editor_state_json,
    d.front_preview_url,
    d.back_preview_url,
    'DRAFT',
    d.id,
    d.owner_id,
    NOW(6) - INTERVAL 1 DAY,
    NOW(6) - INTERVAL 1 DAY
FROM designs d
JOIN users remixer ON remixer.id = (
    SELECT u2.id FROM users u2
    WHERE u2.role = 'CUSTOMER' AND u2.status = 'ACTIVE' AND u2.id <> d.owner_id
    ORDER BY u2.id
    LIMIT 1
)
WHERE d.status = 'PUBLISHED'
  AND d.description LIKE 'Shared from the ProductVerse studio.%'
  AND NOT EXISTS (
      SELECT 1 FROM designs r
      WHERE r.original_design_id = d.id AND r.status = 'DRAFT'
  );
