# ProductVerse API Contract

Base URL: `http://localhost:8080/api/v1`

All responses follow the envelope:
```json
{ "success": true, "message": "...", "data": {}, "errors": null, "timestamp": "..." }
```

Validation errors include a field map:
```json
{ "success": false, "message": "Validation failed", "errors": { "email": "must be a valid email" } }
```

Paginated responses:
```json
{ "content": [], "page": 0, "size": 20, "totalElements": 100, "totalPages": 5, "last": false }
```

---

## Authentication

### Token contract

All protected endpoints require:
```
Authorization: Bearer <JWT_ACCESS_TOKEN>
```

Token is returned on register and login. Token type is always `Bearer`.
Logout is client-side — discard the token. No server-side blacklist by default.

---

## Endpoints

### Auth (`/auth`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | Public | Register. Body: `{displayName, username, email, password, confirmPassword, securityQuestion, securityAnswer, role?}`. `username` is 3–30 chars (`A-Z a-z 0-9 . _ -`) and unique; `role` may only be `CUSTOMER` (brands use `/brands/register`; admins are provisioned by the backend). |
| POST | `/auth/login` | Public | Login. Body: `{identifier, password}` where `identifier` is the email **or** username (`email` is also accepted as an alias for `identifier`). Returns `{accessToken, tokenType, expiresIn, user}`. |
| POST | `/auth/logout` | Any | Client discards token. |
| POST | `/auth/change-password` | Auth | Body: `{currentPassword, newPassword}`. |
| GET | `/auth/security-question?identifier=` | Public | Password recovery step 1 — returns `{question}` for the account, or `400` if no security question is set. |
| POST | `/auth/reset-password` | Public | Password recovery step 2. Body: `{identifier, answer, newPassword, confirmPassword}`. Answers are compared case-insensitively and trimmed. |
| PUT | `/auth/security-question` | Auth | Set/update the signed-in user's recovery question. Body: `{currentPassword, question, answer}`. |

### Users (`/users`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/users/me` | Auth | Current user profile (includes email, role, status). |
| PATCH | `/users/me` | Auth | Update profile. Body: `{displayName?, avatarUrl?, profileDescription?}`. |
| GET | `/users/{userId}/profile` | Public | Public profile (no email). |

### Categories (`/categories`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/categories` | Public | Root categories with subcategories. |
| GET | `/categories/{id}` | Public | Single category. |
| GET | `/categories/{id}/subcategories` | Public | Subcategories. |
| POST | `/categories` | ADMIN | Create category. |
| PUT | `/categories/{id}` | ADMIN | Update category. |
| DELETE | `/categories/{id}` | ADMIN | Soft-delete. |

### Products (`/products`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/products` | Public | Search/browse. Query: `search, categoryId, brandId, minPrice, maxPrice, page, size, sortBy, sortDir`. |
| GET | `/products/{id}` | Public | Full product detail with variants. |
| GET | `/products/slug/{slug}` | Public | By slug. |
| GET | `/products/{id}/variants` | Public | Available variants. |
| POST | `/products` | BRAND/ADMIN | Create product (starts as DRAFT). |
| PUT | `/products/{id}` | BRAND/ADMIN | Update (owner or admin). |
| POST | `/products/{id}/publish` | BRAND/ADMIN | Publish (requires at least 1 variant). |
| POST | `/products/{id}/deactivate` | BRAND/ADMIN | Deactivate. |
| POST | `/products/{id}/variants` | BRAND/ADMIN | Add variant. |
| PATCH | `/products/{id}/variants/{variantId}/stock` | BRAND/ADMIN | Update stock. Query: `quantity`. |

**Variant fields**: `sku, size, color, fit, sleeveType, priceOverride, stockQuantity, imageUrl`

**Supported fits** (T-shirt): Regular, Oversized, Slim, Boxy, Longline, Cropped  
**Supported sleeve types**: Half Sleeve, Full Sleeve, Three-Quarter Sleeve, Sleeveless

Only fits/sleeve types listed in `supportedFits`/`supportedSleeveTypes` are accepted.

### Designs (`/designs`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/designs` | Auth | Create design. |
| GET | `/designs/my` | Auth | Current user's designs (paginated). |
| GET | `/designs/{id}` | Auth/Public | Owner/admin → any status. Public → PUBLISHED only. |
| PUT | `/designs/{id}` | Auth | Update (owner or admin). Cannot edit ARCHIVED. |
| POST | `/designs/{id}/publish` | Auth | Publish. Requires frontArtworkJson or backArtworkJson. |
| DELETE | `/designs/{id}` | Auth | Soft-delete (archives). |
| POST | `/designs/{id}/duplicate` | Auth | Copy as new DRAFT. |
| POST | `/designs/{id}/remix` | Auth | Remix a PUBLISHED design (cannot remix own). |
| GET | `/designs/ai/status` | Auth | Is AI generation configured? |
| POST | `/designs/ai/generate` | Auth | Generate artwork. Body: `{prompt, negativePrompt?, style?, size?}`. Returns 503 if unconfigured. |

**Design fields**: `name, description, productId, variantId, selectedColor, selectedSize, selectedFit, selectedSleeveType, frontArtworkJson, backArtworkJson, editorStateJson, frontPreviewUrl, backPreviewUrl`

Artwork JSON max: 200KB per field.

### Community (`/community`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/community/feed` | Public | Recent published designs. |
| GET | `/community/feed/popular` | Public | By like count. |
| GET | `/community/feed/product/{productId}` | Public | Designs for a product. |
| POST | `/community/designs/{designId}/like` | Auth | Toggle like. Returns `{designId, likeCount, likedByCurrentUser}`. |
| GET | `/community/designs/{designId}/like` | Auth | Like status. |
| GET | `/community/designs/{designId}/comments` | Public | Paginated comments. |
| POST | `/community/designs/{designId}/comments` | Auth | Add comment. Body: `{content}` (max 2000 chars). |
| PUT | `/community/designs/{designId}/comments/{commentId}` | Auth | Edit own comment. |
| DELETE | `/community/designs/{designId}/comments/{commentId}` | Auth | Delete (owner or admin). |

### Cart (`/cart`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/cart` | Auth | Get cart. Includes `subtotal`, `unavailableWarnings`, recalculated server-side prices. |
| POST | `/cart/items` | Auth | Add item. Body: `{variantId, quantity, designId?}`. |
| PATCH | `/cart/items/{itemId}` | Auth | Update quantity. Body: `{quantity}`. |
| DELETE | `/cart/items/{itemId}` | Auth | Remove item. |
| DELETE | `/cart` | Auth | Clear cart. |

Prices are **always recalculated server-side**. Client-submitted prices are ignored.

### Orders (`/orders`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/orders/checkout` | Auth | Create order from cart. Revalidates stock and prices. |
| GET | `/orders` | Auth | Order history (own orders). |
| GET | `/orders/{id}` | Auth | Order detail (own, or admin). |
| POST | `/orders/{id}/cancel` | Auth | Cancel PENDING or CONFIRMED orders. Query: `reason`. |
| PATCH | `/orders/{id}/status` | ADMIN | Update status. Body: `{status, reason?}`. |

**Order statuses**: `PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED → REFUNDED`  
Cancel allowed from: `PENDING`, `CONFIRMED`, `PROCESSING`

Checkout body: `{shippingName, shippingAddressLine1, shippingAddressLine2?, shippingCity, shippingState, shippingPincode, shippingCountry, shippingPhone?, notes?}`

**Pricing rules**: free shipping above ₹999, else ₹99. Tax not applied by default.

### Payments (`/payments`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/payments/orders/{orderId}/initiate` | Auth | Create payment attempt. Returns 503 if provider unconfigured. |
| POST | `/payments/webhooks/razorpay` | Public (sig) | Razorpay webhook. Verified by `X-Razorpay-Signature`. |
| POST | `/payments/webhooks/stripe` | Public (sig) | Stripe webhook. Verified by `Stripe-Signature`. |

Webhooks are idempotent. Orders are only marked `CONFIRMED` after successful signature verification and `payment.captured` / `charge.succeeded` event.

### Reviews (`/products/{productId}/reviews`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/products/{id}/reviews` | Public | Paginated reviews. |
| GET | `/products/{id}/reviews/summary` | Public | `{productId, averageRating, reviewCount}`. |
| POST | `/products/{id}/reviews` | Auth | Submit review. Body: `{rating (1-5), title?, body?}`. One per user per product. |
| PUT | `/products/{id}/reviews/my` | Auth | Update own review. |
| DELETE | `/products/{id}/reviews/{reviewId}` | Auth | Delete (owner or admin). |

### Storage (`/storage`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/storage/upload/avatar` | Auth | Upload avatar. `multipart/form-data`, field: `file`. |
| POST | `/storage/upload/product` | Auth | Upload product image. |
| POST | `/storage/upload/design` | Auth | Upload design preview. |

Allowed types: JPEG, PNG, WebP, GIF. Max 10MB. Returns `{url, type}`.

### Brand onboarding (`/brands`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/brands/register` | Public | Apply as a brand. Body: `{brandName, ownerName, username, businessEmail, contactNumber?, description?, logoUrl?, websiteUrl?, businessAddress, businessRegistrationInfo?, brandCategory, password, confirmPassword, securityQuestion, securityAnswer}`. `username` signs the brand in and must be unique. Creates a BRAND account (initial brand status `PENDING`) plus `brand_profiles`. |

### Brand dashboard (`/brand`) — BRAND role required

All endpoints operate on the signed-in account's own brand profile.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/brand/profile` | Own brand profile + status. |
| PUT | `/brand/profile` | Update profile details (allowed while editable). |
| POST | `/brand/profile/resubmit` | Resubmit a `REJECTED` application for review. |
| GET | `/brand/settings/notifications` | Notification preferences. |
| PUT | `/brand/settings/notifications` | Update preferences. Body: `{orderUpdates, reviewUpdates, accountUpdates}`. |
| GET | `/brand/overview` | Real aggregate stats for the brand. |
| GET | `/brand/products` | Own products (all statuses). |
| POST | `/brand/products` | Create a product (requires `APPROVED` brand). |
| PUT | `/brand/products/{id}` | Update an own product. |
| POST | `/brand/products/{id}/submit` | Submit `DRAFT`/`REJECTED` product → `PENDING_APPROVAL`. |
| POST | `/brand/products/{id}/publish` | Publish an `APPROVED` product → `PUBLISHED`. |
| POST | `/brand/products/{id}/unpublish` | Unpublish → `UNPUBLISHED`. |
| GET | `/brand/products/{id}` | Own product with variants. |
| GET | `/brand/products/{id}/history` | Product approval history. |
| POST | `/brand/products/{id}/variants` | Add variant `{sku, size?, color?, fit?, sleeveType?, priceOverride?, stockQuantity, imageUrl?}`. |
| PATCH | `/brand/products/{id}/variants/{variantId}/stock` | Set stock quantity. Query: `quantity`. |
| GET | `/brand/inventory` | Stock and units sold per variant. |
| GET | `/brand/orders` | Orders containing this brand's items (other brands' items excluded). Query: `status`. |
| GET | `/brand/orders/{orderId}` | One order, own items only. |
| PATCH | `/brand/orders/{orderId}/items/{itemId}/fulfilment` | Update item fulfilment `{status, trackingNumber?, carrier?}`. Allowed: `PENDING→PROCESSING`, `PROCESSING→SHIPPED`, `SHIPPED→DELIVERED`. |
| GET | `/brand/analytics` | Sales analytics for this brand. Commission comes from platform settings. |
| GET | `/brand/reviews` | Reviews on this brand's products. |
| POST | `/brand/reviews/{reviewId}/reply` | Reply to a review. Body: `{reply}`. |

### Notifications (`/notifications`) — Auth

| Method | Path | Description |
|--------|------|-------------|
| GET | `/notifications` | Own notifications. Query: `unreadOnly`, `page`, `size`. |
| GET | `/notifications/unread-count` | Own unread count. |
| POST | `/notifications/{id}/read` | Mark one as read. |
| POST | `/notifications/read-all` | Mark all as read. |

Notifications are only generated by real domain events (brand application submitted, product submitted, order placed, review received). Dashboards never seed fake rows.

### Reports (`/reports`) — Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/reports` | Report content. Body: `{contentType, contentId, reason, details?}`. |

### Admin (`/admin`) — ADMIN role required

**Customers, orders, dashboards**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/users` | List all users. Query: `page`, `size`. |
| GET | `/admin/users/{userId}` | User detail. |
| PATCH | `/admin/users/{userId}/status` | Update status. Body: `{status, reason?}`. |
| GET | `/admin/orders` | All orders. Query: `status`, `page`, `size`. |
| PATCH | `/admin/orders/{orderId}/status` | Update order status. |
| GET | `/admin/dashboard` | Real dashboard metrics. |
| GET | `/admin/analytics` | Platform sales analytics. Query: `days` (1–365, default 30). |

**Brands**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/brands` | List brand profiles. Query: `status`, `search`, `page`, `size`. |
| GET | `/admin/brands/{id}` | Brand detail. |
| GET | `/admin/brands/{id}/history` | Status change history. |
| POST | `/admin/brands/{id}/approve` | Approve application. |
| POST | `/admin/brands/{id}/reject` | Reject. Body: `{reason}`. |
| POST | `/admin/brands/{id}/suspend` | Suspend. Body: `{reason}`. |
| POST | `/admin/brands/{id}/reactivate` | Reactivate. |

**Products**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/products` | All products. Query: `status`, `page`, `size`. |
| GET | `/admin/products/{id}` | Product with variants. |
| GET | `/admin/products/pending` | Products awaiting approval. |
| POST | `/admin/products/{id}/approve` | Approve. |
| POST | `/admin/products/{id}/reject` | Reject. Body: `{reason}`. |
| POST | `/admin/products/{id}/suspend` | Suspend. Body: `{reason}`. |
| POST | `/admin/products/{id}/restore` | Restore suspended → `UNPUBLISHED`. |
| POST | `/admin/products/{id}/unpublish` | Force-unpublish. |
| GET | `/admin/products/{id}/history` | Approval history. |

**Payments, reports, reviews, settings, audit**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/payments` | Payment transactions. Query: `status`, `page`, `size`. Read-only — status changes only via verified provider webhooks. |
| GET | `/admin/reports` | Content reports. Query: `status`, `page`, `size`. |
| PATCH | `/admin/reports/{id}` | Resolve/dismiss. Body: `{status, resolutionNote?}`. |
| GET | `/admin/reviews` | All product reviews. Query: `rating`, `search`, `page`, `size`. |
| DELETE | `/admin/reviews/{id}` | Soft-delete a review (writes an audit entry). |
| GET | `/admin/settings` | Platform settings. |
| PUT | `/admin/settings/{key}` | Update a setting. Body: `{value, description?}`. |
| GET | `/admin/audit-logs` | Administrative audit trail. Query: `page`, `size`. |

An admin cannot mark a payment as paid: only a signature-verified webhook from the configured provider can change payment status.

---

## Error Codes

| HTTP | Code | Meaning |
|------|------|---------|
| 400 | `BUSINESS_ERROR` | Invalid business operation |
| 400 | `EMPTY_CART` | Checkout with no items |
| 400 | `INSUFFICIENT_STOCK` | Not enough stock |
| 400 | `PAYLOAD_TOO_LARGE` | Artwork JSON > 200KB |
| 400 | `INVALID_TRANSITION` | Invalid order status change |
| 400 | `ALREADY_PAID` | Duplicate payment attempt |
| 401 | — | Missing or expired JWT |
| 403 | — | Insufficient role or not owner |
| 404 | — | Resource not found |
| 409 | — | Duplicate (email, SKU, review) |
| 503 | — | Payment or AI provider not configured |

---

## Frontend Integration Notes

1. Store the JWT in memory or `sessionStorage`. Avoid `localStorage` in high-security contexts.
2. Send `Authorization: Bearer <token>` on every protected request.
3. On 401, redirect to login.
4. Never send prices from the frontend — the server always recalculates.
5. Artwork JSON is stored as-is. The server does not parse it; treat it as opaque editor state.
6. Design preview URLs are reference strings — the server stores them but does not verify they exist.
7. For the payment flow: POST `/payments/orders/{id}/initiate` → redirect to `checkoutUrl` → handle webhook callback server-side.
