# ProductVerse Testing Guide

## Test Structure

```
src/test/java/com/productverse/backend/
├── auth/
│   └── AuthServiceTest.java          # Registration (username + security question), login by email/username, password change
├── product/
│   └── ProductServiceTest.java       # Product creation, variants, publish rules
├── cart/
│   └── CartServiceTest.java          # Cart operations, pricing, stock checks
├── order/
│   └── OrderServiceTest.java         # Server-side pricing, stock, status transitions
├── community/
│   └── CommunityServiceTest.java     # Likes, comments, access control
└── integration/
    ├── BaseIntegrationTest.java       # Testcontainers MySQL setup
    └── FullFlowIntegrationTest.java   # End-to-end 23-step flow test
```

## Running Tests

### Unit tests (no Docker required)

```bash
./mvnw test
```

These mock all external dependencies and run quickly.

### Integration tests (Docker required)

```bash
./mvnw verify
```

Testcontainers pulls `mysql:8.0`, starts it, runs Flyway migrations,
then executes the full 23-step flow test.

### Skip integration tests

```bash
./mvnw test -Dexclude=**/integration/**
```

## What the integration test verifies

1. Customer registration and JWT token issuance
2. Authenticated current-user endpoint
3. Brand registration with BRAND role
4. Product creation (starts as DRAFT)
5. Adding a variant with supported fit validation
6. Publishing the product (requires variant)
7. Browsing the public product catalog
8. Getting product detail with variants
9. Creating a design linked to the product/variant
10. Publishing the design
11. Liking a design (another user)
12. Commenting on a design
13. Community feed returns published designs
14. Adding items to cart (server-side stock and price checks)
15. Getting cart with server-calculated subtotal
16. Checkout — server-calculated totals (shipping threshold, no client price trusted)
17. Retrieving own order with snapshot fields
18. Verifying another user CANNOT view the order (returns 404)
19. Unauthenticated request returns 401
20. Customer cannot access admin endpoint (returns 403)
21. Brand cannot publish another user's design (returns 403)
22. Self-registration as ADMIN is rejected (returns 400)
23. Order cancellation by owner restores stock

## Key assertions

- Server always recalculates prices (client-submitted prices are never trusted)
- Stock is deducted at checkout and restored on cancellation
- Order items preserve snapshots (product name, SKU, unit price)
- Role boundaries are enforced at both URL and service layer
- Admin self-registration is blocked
- IDOR is prevented (users cannot see other users' private resources)

## Test database

Integration tests use an isolated Testcontainers MySQL container.
No production or development database is used. The container is
discarded after the test run (or reused across runs for speed with `withReuse(true)`).

## Last verified run

Run on 2026-11-14 (Docker not running in this environment):

| Suite | Result |
|---|---|
| Unit tests (Auth, Cart, Community, Order, Product, context load) | 46 run, 0 failures, 0 errors |
| `FullFlowIntegrationTest` | 23 skipped (Docker/Testcontainers unavailable in this environment) |
| **`./mvnw test` total** | **69 run, 0 failures, 0 errors, 23 skipped — BUILD SUCCESS** |

Frontend checks (`pv-frontend`): `npm run build` succeeds. `npm run lint` reports 3 pre-existing errors in Design Studio files (`ManualStudioWorkspace.jsx` unused import, `ProductSilhouettes.jsx` unused React import, `ProductSelectionPage.jsx` setState-in-effect) and 1 hook warning — none in brand/admin code.

## Manual end-to-end verification (2026-11-14)

Verified in the running app against real MySQL data:

1. Brand registration → admin approval → brand dashboard unlocks product management.
2. Product create → variant → submit → admin approve → admin publish → visible in marketplace.
3. Customer registration → cart → checkout (order totals server-calculated).
4. Brand sees only its own items; fulfilment `PENDING → PROCESSING → SHIPPED → DELIVERED` with tracking.
5. Inventory and analytics read real data; commission read from `platform_settings`.
6. Customer review → brand reply → admin review moderation (list/search/rating filter/remove + audit entry).
7. Admin community moderation: comment listing and removal on a published design.
8. Admin notifications: real event notifications, single mark-read and mark-all-read.

Payment remains `UNPAID`/`CREATED` — no provider is configured, so the UI correctly reports that payment processing is unavailable instead of faking success.
