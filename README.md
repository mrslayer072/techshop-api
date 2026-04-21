# TechShop API

Production-grade backend for [TechShop](https://github.com/mrslayer072/TechShop) — a Persian e-commerce storefront for mobiles, laptops, headphones, tablets, and accessories.

Node.js + Express + TypeScript + Prisma + PostgreSQL + Redis.

---

## Stack

| Layer            | Choice                                         |
| ---------------- | ---------------------------------------------- |
| Runtime          | Node.js 20+                                    |
| Framework        | Express 4                                      |
| Language         | TypeScript (strict mode)                       |
| ORM              | Prisma                                         |
| Database         | PostgreSQL 16                                  |
| Cache / sessions | Redis 7                                        |
| Auth             | JWT access + refresh (with rotation)           |
| Validation       | Zod                                            |
| Password hashing | bcrypt (12 rounds)                             |
| Security         | helmet, CORS allow-list, express-rate-limit    |
| Logging          | Morgan (HTTP) + custom structured logger (app) |
| Container        | Docker multi-stage (non-root runtime)          |

---

## Project layout

```
src/
├── config/          env, db, cors, rateLimit
├── controllers/     HTTP ↔ service translation (thin)
├── middleware/      auth, admin, validate, error, notFound
├── routes/          per-namespace routers + index aggregator
├── schemas/         Zod schemas (one per domain)
├── services/        business logic (all Prisma access lives here)
├── types/           shared TS types + Express augmentation
├── utils/           errors, jwt, password, logger, orderNumber
├── app.ts           Express app wiring (no listen)
└── index.ts         entry point (bootstrap + graceful shutdown)
prisma/
├── schema.prisma    data model
└── seed.ts          idempotent dev seed
```

### Architectural rules

1. **Controllers are thin.** They parse HTTP, call a service, shape the response. No DB calls, no conditional branching on domain rules.
2. **All Prisma access lives in services.** Controllers never import `prisma`.
3. **All errors flow through the central error middleware.** Throw a typed `AppError` subclass (`NotFoundError`, `ConflictError`, etc.) — don't construct ad-hoc responses.
4. **Validation is always Zod → `validate` middleware.** Request shapes are never hand-parsed inside handlers.
5. **Auth is always middleware, never inline.** `requireAuth` then `requireAdmin` for admin routes.

---

## Getting started

### Prerequisites

- Node.js **20+**
- PostgreSQL **16+** (or Docker)
- Redis **7+** (or Docker)

### Local setup

```bash
# 1. Install
npm install

# 2. Copy env template and fill in real values
cp .env.example .env

# 3. Start Postgres + Redis (if you don't have them running natively)
docker compose up -d postgres redis

# 4. Apply schema
npm run db:push

# 5. Seed categories, products, and the admin user
npm run db:seed

# 6. Start the dev server with hot reload
npm run dev
```

The API listens on `http://localhost:4000`. Health check: `GET /health`.

### With Docker (full stack)

```bash
docker compose up -d --build
docker compose exec api npx prisma db push
docker compose exec api npm run db:seed
```

---

## Environment variables

All env vars are validated by Zod at startup. The server refuses to boot on invalid config.

| Var                  | Purpose                                       | Required  | Example                                     |
| -------------------- | --------------------------------------------- | --------- | ------------------------------------------- |
| `PORT`               | HTTP port                                     | no        | `4000`                                      |
| `NODE_ENV`           | `development` \| `production` \| `test`       | no        | `development`                               |
| `DATABASE_URL`       | Postgres connection string                    | **yes**   | `postgresql://user:pass@host:5432/techshop` |
| `REDIS_URL`          | Redis connection string                       | **yes**   | `redis://localhost:6379`                    |
| `JWT_ACCESS_SECRET`  | ≥32 chars; must differ from refresh secret    | **yes**   | generate with `openssl rand -base64 48`     |
| `JWT_REFRESH_SECRET` | ≥32 chars; must differ from access secret     | **yes**   | generate with `openssl rand -base64 48`     |
| `JWT_ACCESS_EXPIRY`  | e.g. `15m`, `1h`                              | no        | `15m`                                       |
| `JWT_REFRESH_EXPIRY` | e.g. `7d`, `30d`                              | no        | `7d`                                        |
| `CORS_ORIGIN`        | Exact frontend origin allowed to call the API | **yes**   | `http://localhost:3000`                     |
| `ADMIN_EMAIL`        | Seeded admin user's email                     | seed only | `admin@techshop.ir`                         |
| `ADMIN_PASSWORD`     | Seeded admin user's password                  | seed only | `AdminPass123!`                             |

---

## Scripts

| Command              | What it does                                        |
| -------------------- | --------------------------------------------------- |
| `npm run dev`        | `tsx watch src/index.ts` — hot reload               |
| `npm run build`      | `tsc` → `dist/`                                     |
| `npm start`          | `node dist/index.js` (production)                   |
| `npm run db:push`    | Sync Prisma schema to the DB (no migration history) |
| `npm run db:migrate` | Create + apply a named migration                    |
| `npm run db:seed`    | Run the seed script                                 |
| `npm run db:studio`  | Open Prisma Studio                                  |
| `npm run db:reset`   | Drop, recreate, reapply, reseed                     |
| `npm run typecheck`  | `tsc --noEmit`                                      |
| `npm run lint`       | ESLint                                              |

---

## API reference

Base URL: `/api`. All responses wrap data in `{ data }` on success and `{ error: { message, code, details? } }` on failure.

### Auth — `/api/auth`

| Method | Path        | Auth | Rate limit | Body                                |
| ------ | ----------- | ---- | ---------- | ----------------------------------- |
| POST   | `/register` | —    | 5 / 15min  | `{ name, email, password, phone? }` |
| POST   | `/login`    | —    | 10 / 15min | `{ email, password }`               |
| POST   | `/refresh`  | —    | global     | `{ refreshToken }`                  |
| POST   | `/logout`   | —    | global     | `{ refreshToken }`                  |
| GET    | `/me`       | user | global     | —                                   |

Refresh tokens **rotate** — each `/refresh` revokes the token it just consumed and issues a new pair. Replay of a revoked token returns 401.

### Products — `/api/products`

| Method | Path          | Auth  | Notes                                                                                                                                  |
| ------ | ------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/`           | —     | Supports `?page`, `?limit`, `?category`, `?search`, `?featured`, `?minPrice`, `?maxPrice`, `?sort=newest\|price-asc\|price-desc\|name` |
| GET    | `/slug/:slug` | —     | Public product detail                                                                                                                  |
| GET    | `/:id`        | —     | By cuid                                                                                                                                |
| POST   | `/`           | admin | Create                                                                                                                                 |
| PATCH  | `/:id`        | admin | Partial update                                                                                                                         |
| DELETE | `/:id`        | admin | Delete                                                                                                                                 |

### Categories — `/api/categories`

| Method | Path     | Auth | Notes                  |
| ------ | -------- | ---- | ---------------------- |
| GET    | `/`      | —    | List all               |
| GET    | `/:slug` | —    | One by slug with count |

### Orders — `/api/orders` (all require auth)

| Method | Path   | Notes                                             |
| ------ | ------ | ------------------------------------------------- |
| POST   | `/`    | Creates order, decrements stock, returns snapshot |
| GET    | `/`    | Lists caller's orders (paginated, `?status=`)     |
| GET    | `/:id` | Caller's order only (ownership enforced)          |

### User profile — `/api/user` (all require auth)

| Method | Path             | Body                               |
| ------ | ---------------- | ---------------------------------- |
| PATCH  | `/profile`       | `{ name?, phone? }`                |
| POST   | `/password`      | `{ currentPassword, newPassword }` |
| GET    | `/addresses`     | —                                  |
| POST   | `/addresses`     | Full address                       |
| PATCH  | `/addresses/:id` | Partial                            |
| DELETE | `/addresses/:id` | —                                  |

### Contact — `/api/contact`

| Method | Path        | Auth  | Rate limit | Notes                  |
| ------ | ----------- | ----- | ---------- | ---------------------- |
| POST   | `/`         | —     | 3 / 15min  | Public submit          |
| GET    | `/`         | admin | global     | Inbox (paginated)      |
| PATCH  | `/:id/read` | admin | global     | Mark a message as read |

### Admin — `/api/admin` (all require admin)

| Method | Path                 | Notes                                  |
| ------ | -------------------- | -------------------------------------- |
| GET    | `/orders`            | All orders (paginated, `?status=`)     |
| GET    | `/orders/:id`        | Any order (with customer info)         |
| PATCH  | `/orders/:id/status` | Advance status; terminal states locked |
| GET    | `/users`             | All users (paginated)                  |
| GET    | `/users/:id`         | Full detail + recent orders            |
| PATCH  | `/users/:id/role`    | Promote/demote; can't demote self      |

---

## Error response shape

```json
{
  "error": {
    "message": "Human message (localized when user-facing)",
    "code": "NOT_FOUND",
    "details": { "field": ["message"] }
  }
}
```

`code` is one of `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `INTERNAL_ERROR`.

Prisma errors are normalized: `P2002` → 409 Conflict, `P2025` → 404 Not Found. Anything else becomes a 500 with a generic message in production (full detail in dev).

---

## Security notes

- **bcrypt 12 rounds** for passwords. Never stored in plaintext, never logged.
- **JWT rotation** prevents refresh-token replay.
- **Password change revokes all refresh tokens** — existing sessions are forced to re-auth.
- **Helmet** sets a baseline of security headers on every response.
- **CORS allow-list** — only `CORS_ORIGIN` is allowed; credentials enabled.
- **Rate limits** are per-IP and tuned per endpoint (login/register/contact tighter than general).
- **No user enumeration** — login returns the same generic message for "no such email" and "wrong password".
- **Non-root Docker runtime** — the `node` user runs the compiled bundle.

---

## License

Private / proprietary. See the main TechShop repository for terms.
