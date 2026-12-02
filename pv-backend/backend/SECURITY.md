# ProductVerse Security Documentation

## Authentication

- **Method**: Stateless JWT (HS256) via `Authorization: Bearer <token>` header.
- **Secret**: Set via `JWT_SECRET` env var. Must be ≥ 32 characters. Validated at startup.
- **Expiry**: Configurable via `JWT_EXPIRATION_MS` (default 24h).
- **Logout**: Client discards the token. For revocation, implement a server-side token denylist backed by Redis.
- **Passwords**: BCrypt hashed (cost factor 10). Plain-text passwords are never stored or logged.
- **Admin bootstrap**: Admin accounts cannot be self-registered. Create via direct database INSERT or a restricted admin CLI.

## Authorization

- **Roles**: `CUSTOMER`, `BRAND`, `ADMIN`.
- **URL-level rules** enforced in `SecurityConfig` (stateless, no sessions).
- **Method-level rules** enforced with `@PreAuthorize` in controllers.
- **Service-layer ownership checks** prevent IDOR attacks (users cannot access or modify other users' data even with valid JWT).

## CORS

- Allowed origins are configured exclusively via `CORS_ALLOWED_ORIGINS` — no wildcards with credentials.
- Allowed methods: GET, POST, PUT, PATCH, DELETE, OPTIONS.
- Credentials allowed only for listed origins.

## JWT Threats

| Threat | Mitigation |
|--------|-----------|
| Token forgery | Server-side HMAC-SHA256 signature verification |
| Token replay after logout | Short expiry; implement Redis denylist if needed |
| Secret exposure | Secret only in env var, never in source or logs |
| Algorithm confusion | JJWT 0.12 enforces explicit algorithm |

## Payment Security

- Provider credentials are server-only (env vars), never sent to frontend.
- Webhooks authenticated by provider signature before any state change.
- Webhook handler is idempotent (duplicate event IDs are ignored).
- Orders are never confirmed by client-submitted success status.
- Raw card data is never stored.
- Payment secrets are never logged.

## Input Validation

- All request bodies validated with Bean Validation (`@Valid`).
- File uploads: type whitelist (JPEG/PNG/WebP/GIF), size limit, server-generated filenames, path traversal guard.
- Artwork JSON: 200KB payload cap.
- Monetary values use `BigDecimal` — no floating point.

## Error Handling

- Stack traces never returned to clients.
- Database errors never exposed in API responses.
- Internal exceptions logged server-side only.

## Production Checklist

- [ ] Set `JWT_SECRET` to a strong random 48+ char base64 string.
- [ ] Use TLS/HTTPS only in production.
- [ ] Set `CORS_ALLOWED_ORIGINS` to the exact production frontend URL.
- [ ] Set `spring.jpa.show-sql=false`.
- [ ] Restrict actuator endpoints: `management.endpoints.web.exposure.include=health`.
- [ ] Set `springdoc.swagger-ui.enabled=false` in production.
- [ ] Configure a rate limiter (e.g. Bucket4j) on `/auth/login`, `/auth/register`, `/designs/ai/generate`.
- [ ] Use a secrets manager (AWS Secrets Manager, Vault) for credentials.
- [ ] Enable MySQL TLS (`useSSL=true` in `DB_URL`).
- [ ] Set `management.endpoint.health.show-details=never` for unauthenticated health checks.
- [ ] Ensure `./uploads` directory is not publicly served directly — proxy through the application.
