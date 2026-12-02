# ProductVerse — Full-Stack Application

Complete integration of the Spring Boot backend and React/Vite frontend.

```
productverse/
├── backend/    Spring Boot 3 · Java 21 · MySQL 8 · Flyway · JWT
└── frontend/   React 18 · Vite · Framer Motion · Fabric.js · Three.js
```

---

## Prerequisites

| Tool | Version |
|---|---|
| Java JDK | 21+ |
| Maven | 3.9+ (or use `./mvnw`) |
| Node.js | 18+ |
| MySQL | 8.0+ |

---

## 1 — Backend setup

### 1a. Create the database

```sql
CREATE DATABASE IF NOT EXISTS productverse
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 1b. Configure local properties

Copy and edit the local config file:

```bash
# backend/src/main/resources/application-local.properties
```

Minimum required edits:

```properties
spring.datasource.password=YOUR_MYSQL_PASSWORD

# Generate with:  openssl rand -base64 32
app.jwt.secret=YOUR_32_CHAR_BASE64_SECRET
```

### 1c. Start the backend

```bash
cd backend

# Windows PowerShell
.\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=local

# macOS / Linux
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

Backend starts on **http://localhost:8080**  
Swagger UI: **http://localhost:8080/swagger-ui.html**  
Flyway runs automatically and creates all tables + seeds categories.

### 1d. Create the first ADMIN user

Register a normal account via the frontend, then run this SQL once:

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'your@email.com';
```

---

## 2 — Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Frontend starts on **http://localhost:5173**

The Vite dev server proxies all `/api` calls to `localhost:8080` automatically —
no CORS issues during development.

### Environment variable (optional override)

The default `.env` already contains:
```
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

---

## 3 — Optional integrations

All optional providers are disabled by default with honest fallbacks.

### AI design generation

```properties
# backend/src/main/resources/application-local.properties
app.ai.provider=openai
app.ai.openai.api-key=sk-...
```

When `app.ai.provider=none` (default) the studio shows a clear
"AI provider not configured" message. Manual design always works.

### Payment processing

```properties
app.payment.provider=razorpay
app.payment.razorpay.key-id=rzp_...
app.payment.razorpay.key-secret=...
```

When `app.payment.provider=noop` (default) orders are placed but payment
is not collected. The frontend shows an honest banner.

### File storage

```properties
# Local filesystem (default)
app.storage.type=local
app.storage.local.base-path=./uploads
```

---

## 4 — Feature summary

| Feature | Status |
|---|---|
| Registration / Login (JWT) | ✅ Wired to backend |
| Light / Dark theme | ✅ With system preference detection |
| Marketplace browse + search + filter | ✅ Real paginated API |
| Product detail + variant selection | ✅ Real backend |
| Design Studio — 2D Fabric.js editing | ✅ Front + back, undo/redo, text/image |
| Design Studio — 3D preview (T-shirt) | ✅ Three.js procedural model |
| Design Studio — 3D (other products) | ℹ️ Disabled button (no GLB model) |
| AI design generation | ✅ Wired; graceful fallback when unconfigured |
| Save / publish designs | ✅ Real backend |
| Community feed + likes + comments | ✅ Real backend |
| Design remix | ✅ Real backend |
| Cart (add / update / remove) | ✅ Real backend |
| Checkout + order creation | ✅ Real backend |
| Payment initiation | ✅ Wired; honest fallback when unconfigured |
| Order history + detail | ✅ Real backend |
| User profile + password change | ✅ Real backend |
| Admin — user management | ✅ ADMIN role required |
| Admin — order management | ✅ ADMIN role required |
| Animated page transitions + intro splash | ✅ Framer Motion |
| Accessible (ARIA, keyboard nav, reduced motion) | ✅ |

---

## 5 — Production build

```bash
# Frontend
cd frontend
npm run build        # outputs to frontend/dist/

# Backend
cd backend
./mvnw clean package -DskipTests
java -jar target/productverse-backend-*.jar --spring.profiles.active=local
```

Serve `frontend/dist/` with Nginx / Apache and point the backend at your production DB.
