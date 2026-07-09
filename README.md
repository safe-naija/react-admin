# SafeNaija Admin Dashboard

Next.js 15 admin dashboard for the SafeNaija Phase 1 Ibadan pilot.
Built with Tailwind CSS, SWR, and Recharts. Connects to the Fastify backend.

---

## Pages

| Route | Screen | What it does |
|---|---|---|
| `/login` | Login | Email + password → admin JWT |
| `/dashboard` | Home | KPI cards, weekly chart, pending queue preview |
| `/dashboard/moderation` | Moderation queue | Filterable incident list, live refresh |
| `/dashboard/moderation/:id` | Incident detail | Full view + verify/reject with note |
| `/dashboard/alerts` | Alerts | Active alert list + alert composer |
| `/dashboard/users` | Users | Search, reputation, ban/unban |
| `/dashboard/audit` | Audit log | Immutable admin action history |

---

## Quick start

```bash
cd safenaija-admin
npm install
cp .env.example .env.local
# Set NEXT_PUBLIC_API_URL to your backend URL
npm run dev
# → http://localhost:3001
```

---

## Backend changes required

### 1. Register two new route files

Copy from `backend-src/routes/` into your `safenaija-backend/src/routes/`:

```
backend-src/routes/admin.ts       → src/routes/admin.ts
backend-src/routes/admin-auth.ts  → src/routes/admin-auth.ts
```

Then add to `src/server.ts`:
```ts
import adminRoutes     from "./routes/admin";
import adminAuthRoutes from "./routes/admin-auth";

// Inside start():
await app.register(adminAuthRoutes, { prefix: "/api/v1/admin/auth" });
await app.register(adminRoutes,     { prefix: "/api/v1/admin"      });
```

### 2. Run migration

```sql
-- In Supabase SQL editor:
-- backend-src/migrations/009_admin_helpers.sql
```

This adds the `avg_moderation_time_minutes()` RPC used by the stats endpoint.

---

## New backend endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/admin/auth/login` | None | Email + password → admin JWT |
| GET  | `/api/v1/admin/auth/me` | Admin | Validate token, get identity |
| GET  | `/api/v1/admin/stats` | Admin | Dashboard KPI stats |
| GET  | `/api/v1/admin/incidents` | Admin | Moderation queue with reporter join |
| GET  | `/api/v1/admin/incidents/:id` | Admin | Full incident + reporter detail |
| GET  | `/api/v1/admin/alerts` | Admin | All alerts (active + past) |
| GET  | `/api/v1/admin/users` | Admin | User list with search |
| PATCH | `/api/v1/admin/users/:id/ban` | Admin | Ban a user |
| PATCH | `/api/v1/admin/users/:id/unban` | Admin | Unban a user |
| GET  | `/api/v1/admin/audit` | Admin | Last 100 audit log entries |

---

## Creating an admin user

Admin accounts are created directly in the database (not via UI — intentional).

```sql
-- In Supabase SQL editor:
-- 1. Generate a bcrypt hash of the password first via the crypt_hash RPC:
SELECT crypt_hash('YourSecurePassword123!');
-- Copy the returned hash

-- 2. Insert the admin user:
INSERT INTO admin_users (email, password_hash, full_name, role)
VALUES (
  'admin@safenaija.com',
  '$2a$10$...paste-hash-here...',
  'Chioma Okafor',
  'super_admin'
);
```

Available roles: `super_admin` | `moderator` | `analyst`

---

## Deploying to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variable
vercel env add NEXT_PUBLIC_API_URL production
# Enter: https://your-backend.railway.app
```

The dashboard auto-deploys on every `git push` once linked to a Vercel project.

---

## Architecture decisions

| Decision | Reason |
|---|---|
| SWR for data fetching | Auto-revalidation, background refresh, no Redux needed |
| 30s auto-refresh on queue | Moderators see new reports without manual reload |
| JWT in localStorage | Admin-only tool, no XSS risk with proper CSP |
| No UI library | Custom Tailwind components keep bundle small and match brand |
| Recharts for charts | React-native, no canvas quirks, SSR compatible |
| Pre-built area list in composer | Avoids map dependency for Phase 1; add Mapbox in Phase 2 |

---

## Week 3 — Complete ✅

- [x] Push notifications end-to-end (Expo Push + FCM)
- [x] SOS → push + SMS to emergency contacts (Africa's Talking)
- [x] Photo upload to Supabase Storage
- [x] Admin moderation dashboard (Next.js)
