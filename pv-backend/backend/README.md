# ProductVerse Backend

Community-driven product customization platform and marketplace — Spring Boot 4.1.2 REST API.

---

## Prerequisites

| Tool | Version |
|------|---------|
| Java | 21+ |
| Maven | 3.9+ (wrapper included) |
| MySQL | 8.0+ |
| Docker | 20+ (only for integration tests) |

---

## Quick Start

### 1. Create the MySQL database

```sql
CREATE DATABASE productverse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'productverse_user'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON productverse.* TO 'productverse_user'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Configure environment variables

Copy the template and fill in real values. The backend imports `.env` automatically when it starts from the `backend` directory:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```bash
Copy-Item .env.example .env
notepad .env
```

Set `DB_PASSWORD` in `.env` to the same password used when creating the MySQL `productverse_user` account in step 1. Do not leave it as `CHANGE_ME`. If you change the database account password, update `.env` to match. Keep `.env` private; it is excluded from version control.

Alternatively, set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in the process environment before starting the backend.

### 3. Run Flyway migrations + start

Flyway runs automatically on startup.

```bash
./mvnw spring-boot:run
```

On Windows, run `.\mvnw.cmd spring-boot:run` from the backend directory.

The API is available at `http://localhost:8080/api/v1`

### 4. View API documentation

- Swagger UI: http://localhost:8080/api/v1/swagger-ui.html
- OpenAPI JSON: http://localhost:8080/api/v1/api-docs

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `DB_URL` | No | Local `productverse` database | MySQL JDBC connection URL |
| `DB_USERNAME` | No | `productverse_user` | Database username |
| `DB_PASSWORD` | Yes | — | Must match the MySQL account password |
| `JWT_SECRET` | Yes | — | HS256 signing secret (min 32 chars) |
| `JWT_EXPIRATION_MS` | No | `86400000` | Token TTL in ms (24h) |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:3000` | Comma-separated allowed origins |
| `ADMIN_EMAIL` | No | — | Creates the first ADMIN account on startup (never overwrites) |
| `ADMIN_PASSWORD` | No | — | Password for the bootstrap admin (min 8 chars) |
| `ADMIN_NAME` | No | `Platform Admin` | Display name for the bootstrap admin |
| `STORAGE_TYPE` | No | `local` | `local` (default) or future: `s3`, `gcs` |
| `STORAGE_LOCAL_DIR` | No | `./uploads` | Local upload directory |
| `STORAGE_MAX_FILE_SIZE_MB` | No | `10` | Max upload size in MB |
| `AI_PROVIDER` | No | `none` | `openai`, `stability`, or `none` |
| `AI_API_KEY` | No | — | AI provider API key |
| `PAYMENT_PROVIDER` | No | `none` | `razorpay`, `stripe`, or `none` |
| `RAZORPAY_KEY_ID` | No | — | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | No | — | Razorpay key secret |
| `STRIPE_SECRET_KEY` | No | — | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | No | — | Stripe webhook signing secret |

---

## Database Migrations

Flyway manages all schema changes. Migration files are in:
`src/main/resources/db/migration/`

| File | Description |
|---|---|
| `V1__initial_schema.sql` | Core tables: users, products, designs, cart, orders, payments, reviews |
| `V2__seed_categories.sql` | Seeds T-Shirt, Hoodie, Watch categories |
| `V3__align_review_rating_type.sql` | Aligns review rating column type |
| `V4__brand_admin_system.sql` | Brand profiles/history, product approval history, notifications, audit logs, platform settings, content reports, moderation actions |
| `V5__notification_preferences.sql` | Per-user notification preference columns |

On first startup, Flyway runs all pending migrations automatically.
To view migration history: `SELECT * FROM flyway_schema_history;`

---

## Running Tests

### Unit tests only (no Docker required)

```bash
./mvnw test -Dgroups="!integration"
```

### Integration tests (requires Docker)

```bash
./mvnw verify
```

Integration tests use Testcontainers which automatically pulls and starts a MySQL 8.0 container. Docker must be running.

### Run all tests

```bash
./mvnw test
```

---

## Build

```bash
./mvnw clean package -DskipTests
java -jar target/productverse-backend-0.0.1-SNAPSHOT.jar
```

---

## Creating the First Admin Account

Admin accounts cannot be self-registered through the public API (`/auth/register` only creates CUSTOMER accounts; brand registration only creates BRAND accounts).

Recommended: set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and (optionally) `ADMIN_NAME` in `.env` (or the process environment) for one startup. `AdminBootstrap` creates the account only if the email does not already exist, and never changes an existing password.

```powershell
# PowerShell example
$env:ADMIN_EMAIL = "admin@productverse.test"
$env:ADMIN_PASSWORD = "ChangeMe_StrongPass123"
$env:ADMIN_NAME = "Platform Admin"
.\mvnw.cmd spring-boot:run
```

After the account exists, remove the variables (or at least change the password from the UI) and restart.

Bootstrap admins are created without a username, so sign in with the admin **email**. Every account (including new customer/brand sign-ups) can sign in with either its email or its username, and can reset a forgotten password from `/forgot-password` using the security question chosen at sign-up. Admins created before migration V6 have no security question until they set one in Profile → Password recovery.

Do not insert admins by hand unless you have a bcrypt hash available; the bootstrap path is the supported one.

---

## Brand and Admin workflows

| Step | Actor | Endpoint |
|---|---|---|
| Brand applies (name, owner, sign-in username, business email, contact, logo, website, address, registration info, category, password + security question) | Public | `POST /brands/register` → creates BRAND user + brand profile in `PENDING` |
| Admin reviews application | ADMIN | `GET /admin/brands?status=PENDING`, `POST /admin/brands/{id}/approve\|reject\|suspend\|reactivate` |
| Rejected brand corrects and resubmits | BRAND | `PUT /brand/profile`, `POST /brand/profile/resubmit` → back to `PENDING` |
| Brand creates product + variants | BRAND (APPROVED only) | `POST /brand/products`, `POST /brand/products/{id}/variants` |
| Brand submits for approval | BRAND | `POST /brand/products/{id}/submit` → `PENDING_APPROVAL` |
| Admin approves / rejects / suspends / restores / unpublishes | ADMIN | `POST /admin/products/{id}/approve\|reject\|suspend\|restore\|unpublish` |
| Brand publishes an approved product | BRAND | `POST /brand/products/{id}/publish` → `PUBLISHED` (only status visible in the marketplace) |
| Brand fulfils its own order items | BRAND | `PATCH /brand/orders/{orderId}/items/{itemId}/fulfilment` |
| Reviews moderation | ADMIN | `GET /admin/reviews`, `DELETE /admin/reviews/{id}` |
| Notifications (real events only) | Any authenticated user | `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all` |

`BRAND` access is always scoped to the signed-in account's brand profile — endpoints never accept another brand's id. Platform commission is read from `platform_settings` key `commission.percent` (seeded at 10, editable in Admin → Settings); it is not hard-coded in business logic beyond the documented fallback.

---

## Project Structure

```
src/main/java/com/productverse/backend/
├── auth/           # Registration, login, JWT
├── user/           # User profiles
├── category/       # Product categories
├── product/        # Products, variants, images
├── design/         # Saved designs, AI generation
├── community/      # Feed, likes, comments
├── cart/           # Shopping cart
├── order/          # Orders, checkout
├── payment/        # Payment provider abstraction
├── review/         # Product reviews
├── brand/          # Brand onboarding, profile, catalogue, orders, analytics
├── notification/   # In-app notifications (event-driven only)
├── report/         # Content reports
├── settings/       # Platform settings (e.g. commission percentage)
├── audit/          # Administrative audit trail
├── admin/          # Administrative operations and dashboards
├── storage/        # File upload abstraction
├── security/       # JWT filter, Spring Security config
├── config/         # OpenAPI, security beans
└── common/         # Shared exceptions, DTOs, responses
```

---

## Troubleshooting

**`JWT secret too short`** — Set `JWT_SECRET` to at least 32 characters.

**`Flyway baseline error`** — If running against an existing schema, `spring.flyway.baseline-on-migrate=true` is already set.

**`Table not found` after migration** — Verify `spring.jpa.hibernate.ddl-auto=validate` and that Flyway ran successfully (`flyway_schema_history` table must exist).

**CORS errors from frontend** — Add your frontend origin to `CORS_ALLOWED_ORIGINS`.

**Payment returns 503** — Set `PAYMENT_PROVIDER` and required keys. The `none` provider intentionally blocks all payment calls.

**Integration tests skip** — Docker must be running and accessible. Testcontainers will skip if Docker is unavailable.
