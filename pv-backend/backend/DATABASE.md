# ProductVerse Database Documentation

## Engine and charset

- MySQL 8.0+
- `utf8mb4` / `utf8mb4_unicode_ci` on all tables for full Unicode support

## Schema Management

Flyway owns all schema changes. Hibernate is set to `validate` mode — it will fail fast at startup if the schema doesn't match the entities. Never use `ddl-auto=update` in production.

Migration files: `src/main/resources/db/migration/`

## Table Overview

| Table | Description |
|---|---|
| `users` | Accounts: customers, brands, and admins |
| `categories` | Hierarchical product categories |
| `products` | Product catalog (T-Shirt, Hoodie, Watch, etc.) |
| `product_variants` | Per-product SKUs with size, color, fit, stock |
| `product_images` | Gallery images with ordering |
| `designs` | Saved user designs with artwork JSON and preview URLs |
| `design_likes` | Unique like per user per design |
| `design_comments` | Soft-deleted comments on published designs |
| `carts` | One cart per user |
| `cart_items` | Cart items linking variant + optional design |
| `orders` | Order header with shipping address and totals |
| `order_items` | Snapshot of purchased items (preserved after catalog changes) |
| `payments` | Payment attempts with provider references |
| `reviews` | One review per user per product |
| `brand_profiles` | One per BRAND user: business details, status, moderation reasons |
| `brand_status_history` | Every brand status transition with actor and reason |
| `product_approval_history` | Product status transitions (submit/approve/reject/suspend/publish) |
| `notifications` | Per-user in-app notifications produced by real events |
| `audit_logs` | Administrative and brand actions with actor and entity |
| `platform_settings` | Configurable key/value settings (e.g. `commission.percentage`) |
| `content_reports` | User reports against designs/comments/content |
| `moderation_actions` | Moderation decisions linked to reports |

## Key Design Decisions

### Order item snapshots
`order_items` stores `product_name`, `product_sku`, `variant_sku`, `unit_price`, etc. at checkout time. If the product is later renamed or repriced, historical orders are unaffected.

### Soft deletes
`design_comments` and `reviews` use a `deleted TINYINT(1)` flag. Records are never physically removed so audit trails are preserved.

### Monetary precision
All monetary columns are `DECIMAL(12,2)` — exact arithmetic, no floating point.

### Artwork storage
`front_artwork_json`, `back_artwork_json`: `TEXT` (max ~65KB)  
`editor_state_json`: `MEDIUMTEXT` (max ~16MB) — full editor state

### Design remix chain
`designs.original_design_id` → self-referencing FK. Allows tracing remix chains. `SET NULL` on delete prevents cascading deletes.

### Status flows

- Brand (`brand_profiles.status`): `DRAFT → PENDING → UNDER_REVIEW → APPROVED | REJECTED`, `APPROVED → SUSPENDED → APPROVED`. A rejected brand edits its profile and resubmits (`→ PENDING`).
- Product (`products.status`): `DRAFT → PENDING_APPROVAL → APPROVED | REJECTED`; `APPROVED → PUBLISHED → UNPUBLISHED`; `PUBLISHED | UNPUBLISHED → SUSPENDED → UNPUBLISHED`.
- Only `PUBLISHED` products appear in the public marketplace. Customers may browse `APPROVED`/`PUBLISHED` products that are not suspended.
- Order items carry their own `fulfilment_status` (`PENDING → PROCESSING → SHIPPED → DELIVERED`, cancellable before shipping) so each brand fulfils only its own items.

### Commission and money
Platform commission lives in `platform_settings` under key `commission.percent` (V4 seeds `10`, editable from Admin → Settings). Brand analytics read this setting at request time and fall back to the same seeded 10% only if the row is missing. Revenue only counts orders whose payment status is `PAID`.

### Admin bootstrap
`users.role = 'ADMIN'` is never granted through public registration. The backend provisions an admin only from `ADMIN_EMAIL` / `ADMIN_PASSWORD` environment variables on startup (see README), and only when that email does not already exist.

### Notification preferences
`V5` adds `notify_order_updates`, `notify_review_updates`, `notify_account_updates` to `users`. `NotificationService` checks the recipient's preference before writing a row, so brands can opt out of non-critical notifications.

### Sign-in credentials and password recovery
`V6` adds `username` (unique, `VARCHAR(50)`), `security_question` (`VARCHAR(120)`) and `security_answer_hash` (`VARCHAR(255)`) to `users`. Accounts can sign in with either email or username. The recovery answer is trimmed and lower-cased before BCrypt hashing, so `Delhi` and `delhi` both verify. Existing accounts created before V6 keep `username = NULL` and sign in by email until they add a username; they can set a recovery question from Profile → Password recovery.

## Indexes

All foreign key columns are indexed. Additional indexes:
- `users.email` — unique, used for every login/lookup
- `products.status` — catalog browsing always filters by ACTIVE
- `products.category_id` — category filtering
- `orders.user_id` — order history queries
- `orders.order_number` — unique, used for payment webhook lookups
- `payments.provider_reference` — webhook event matching
- `design_likes (design_id, user_id)` — unique, toggle like queries
- `reviews (user_id, product_id)` — unique, one review per user per product

## Environment Variables

```
DB_URL=jdbc:mysql://localhost:3306/productverse?useSSL=false&serverTimezone=UTC
DB_USERNAME=productverse_user
DB_PASSWORD=<secret>
```

## Initial Setup Commands

```sql
CREATE DATABASE productverse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'productverse_user'@'localhost' IDENTIFIED BY '<password>';
GRANT ALL PRIVILEGES ON productverse.* TO 'productverse_user'@'localhost';
FLUSH PRIVILEGES;
```

Flyway runs automatically on application startup and applies all pending migrations.

## Migration History

Check applied migrations:
```sql
SELECT version, description, installed_on, success FROM flyway_schema_history ORDER BY installed_rank;
```
