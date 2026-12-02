# ProductVerse Frontend

React 19 + Vite single-page app for the ProductVerse marketplace, Design Studio, Community, Customer accounts, Brand dashboard and Admin dashboard.

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 20+ (verified with 24) |
| npm | 10+ |
| Backend | `pv-backend/backend` running on `http://localhost:8080` |

## Windows (PowerShell) — first run

```powershell
cd "C:\Users\hp\Videos\Productverse\pv-frontend"
Copy-Item .env.example .env.local -ErrorAction SilentlyContinue
# Edit .env.local if the API is not on http://localhost:8080/api/v1
notepad .env.local
npm install
npm run dev
```

The app opens at `http://localhost:5173`. Start the backend first (see `pv-backend/backend/README.md`), otherwise dashboards show a connection error.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` | Backend API base URL. Inlined at build time. |

Only `VITE_`-prefixed variables are exposed to the browser. Never put secrets here.

## Scripts

```bash
npm run dev      # Vite dev server with HMR
npm run build    # production build into dist/
npm run preview  # serve the production build locally
npm run lint     # ESLint
```

## Roles and entry points

| Role | Route | Notes |
|---|---|---|
| Public | `/`, `/marketplace`, `/community`, `/design-studio` | Design Studio saves require login; route guards are backed by API authorization. |
| CUSTOMER | `/profile`, `/orders`, `/cart` | Registration via `/register` with a username, email, password, confirm password and a security question. Sign in with email **or** username at `/login`; recover passwords at `/forgot-password`. |
| BRAND | `/brand` (tabs: `?tab=overview\|products\|add-product\|approvals\|orders\|inventory\|reviews\|analytics\|profile\|settings\|notifications`) | Apply at `/brand/register`; sign in at `/brand/login` (wrong-role credentials are rejected on that page). Product tools unlock after an admin approves the brand. |
| ADMIN | `/admin?tab=…` | Sign in at `/admin/login` (wrong-role credentials are rejected). Created only by the backend bootstrap (`ADMIN_EMAIL`/`ADMIN_PASSWORD`); admins created before the username feature sign in by email. Tabs include dashboard, brands, brand applications, products, approvals, categories, customers, orders, payments, community, reviews, reports, analytics, notifications, settings, audit logs. |

All three sign-in pages share one 3D flip card (`src/pages/auth/AuthPage.jsx`): the User / Brand / Admin tabs flip the card left-to-right, and "Create an account" flips the whole layout — brand panel and form together — upside down to the customer sign-up details, with both boxes stretching to the same height. `/brand/login` and `/admin/login` open with their role preselected, and a successful sign-in is rejected if the account's role does not match the selected tab.

Signed-in users can add or change their recovery question from Profile → Password recovery (current password required).

Frontend guards are convenience only. Every protected action is re-checked by the backend (role + ownership).

## Design system

The UI is a theme-driven glassmorphism system. All styling flows from CSS custom properties in `src/index.css` — never hardcode colors or timings in page stylesheets.

| Layer | Tokens | Notes |
|---|---|---|
| Surfaces | `--cm-glass-bg`, `--cm-surface(-alt/-elevated)`, `--cm-card-bg` | Translucent fills. Always pair with `backdrop-filter: blur(var(--cm-glass-blur)) saturate(1.35)` plus `--cm-glass-border`; elevated layers (dialogs, menus) use `--cm-surface-elevated` + `--cm-shadow-lg`. |
| Inks | `--cm-ink`, `--cm-ink-soft`, `--cm-ink-faint` | Text hierarchy for both themes. |
| Lines | `--cm-line`, `--cm-line-strong`, `--cm-line-subtle` | Hairline borders and dividers. |
| Backdrop | `--cm-ambient` | Fixed gradient wash on `body` that the glass blurs. |
| Motion | `--cm-ease-standard` (expo-out), `--cm-ease-in-out`, `--cm-ease-bounce`, `--cm-duration-fast/-/-slow`, `--cm-transition-fast/-normal/-slow` | One easing language; use the transition tokens everywhere instead of raw `ease`. |

Motion behavior: route roots fade in via `cm-page-enter`, card grids rise in with a capped stagger via `cm-rise-in`, and all hover lifts use token transitions. Entrance animations use `fill-mode: backwards` so no transform lingers and hover states stay authoritative. `prefers-reduced-motion: reduce` disables all of it globally.

## Known limitations

- Payment provider is not configured, so checkout leaves orders unpaid and the UI says so instead of simulating success.
- No browser E2E suite is committed; verification is manual plus backend unit tests. See `pv-backend/backend/TESTING.md`.
- `npm run lint` currently reports 3 pre-existing errors in Design Studio files (unused imports, a `setState` inside an effect). Brand/Admin code is lint-clean.
