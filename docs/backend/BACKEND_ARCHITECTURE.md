# Backend architecture

Related: [structure](BACKEND_CODEBASE_STRUCTURE.md), [features](BACKEND_FEATURE_DOCUMENTATION.md), [database](DATABASE_ARCHITECTURE.md), [setup](BACKEND_SETUP_GUIDE.md).

## Technology stack

| Concern | Choice | Declared version |
|---------|--------|------------------|
| Framework | NestJS | `@nestjs/common` `^12.0.1` |
| HTTP adapter | Express via `@nestjs/platform-express` | `^12.0.1` |
| Language | TypeScript, ESM | `typescript` `^6.0.2` |
| Database driver | `pg` | `^8.23.1` |
| Passwords | `bcryptjs` | `^3.0.3` |
| Tokens | `jsonwebtoken` | `^9.0.3` |
| Tests | Vitest and Supertest | See `backend/package.json` |
| Lint | oxlint | `^1.58.0` |

`backend/README.md` requires Node.js 22+ and PostgreSQL 16+.

## Application architecture

The API is a modular NestJS monolith:

```mermaid
flowchart TD
  main[main.ts] --> app[AppModule]
  app --> db[DbModule]
  app --> auth[AuthModule]
  app --> data[DataModule]
  app --> storage[StorageModule]
  app --> connectors[ConnectorsModule]
  app --> health[AppController]
```

`UsersModule` is not imported.

## Entry points

- Development: `nest start --watch` (`npm run start:dev`)
- Production: `node dist/main` after `nest build`
- Bootstrap: `backend/src/main.ts`

Startup loads `.env` without overriding variables already present, creates the Nest app, enables CORS with credentials, and listens on `PORT` or `3001`.

No global validation pipe, exception filter, or guard is registered.

## Routing architecture

Controllers declare path prefixes. There is no global `/api` prefix.

| Prefix | Controller |
|--------|------------|
| `/` and `/health` | `AppController` |
| `/auth` | `AuthController` |
| `/data` | `DataController` |
| `/storage/evidence` | `StorageController` |
| `/connectors` | `ConnectorsController` |

## Controllers, services, and business logic

Controllers are thin. Services own validation and persistence:

- `AuthService` — accounts, JWT, password reset
- `DataService` — table allow-list, authorization, SQL
- `StorageService` — evidence files and signed URLs
- `ConnectorsService` — readiness, collect, persist

## Middleware

CORS is the only HTTP middleware configured in `main.ts`. Auth is implemented as Nest guards, not Express middleware.

## Authentication

JWT HS256, 7-day expiry, claims `sub` and `email`. `AuthGuard` verifies the token and reloads the user from `users`. `OptionalAuthGuard` is used only on `/data/query` so public audit-request inserts can proceed without a token.

Passwords are bcrypt hashes with cost 10. Reset tokens are stored as SHA-256 hashes.

## Authorization

Implemented in application code, replacing the earlier database RLS design described in `frontend/AGENTS.md`. See [backend features](BACKEND_FEATURE_DOCUMENTATION.md).

## Database integration

`DbService` owns the pool and runs `sql/schema.sql` plus `sql/seed.sql` on boot. Date and timestamp parsers return strings.

## Models and schemas

There is no ORM. Table shapes are SQL plus the column allow-list in `backend/src/db/tables.ts`. The Nest `User` entity under `src/users` is an empty scaffold class and is unused.

## Validation

Manual checks in services. Unknown tables or columns fail. `/data/query` does not use class-validator DTOs.

## Exception handling

`DataService.run` catches errors and returns `{ data: null, error: { message } }` with HTTP 200. Guards throw 401. Signed file download throws 400. Connector authorization failures throw and become 500 unless Nest maps them otherwise.

## Logging

Nest default logger plus `console.log` of password reset URLs. No structured logging library is configured. `@nestjs/observe` is a dependency and is not imported by application modules.

## File storage

Local disk under `UPLOAD_DIR`. Path traversal is rejected. Content type is stored in a sidecar file.

## Background jobs and queues

Not implemented.

## Notifications

Not implemented, except the reset-link log line.

## Payment integrations

None for billing. Stripe is an evidence source only.

## Third-party integrations

GitHub App installation tokens and Stripe restricted keys. Details: [integrations](../integrations/THIRD_PARTY_INTEGRATIONS.md).

## Security implementation

- Parameterized SQL
- Table and column allow-lists
- Organization membership predicates
- Role checks on writes
- Read-only connector scope refusal and URL allow-lists
- HMAC signed download URLs
- CORS limited to configured frontend origins when `FRONTEND_ORIGIN` is set

Development fallbacks exist for `JWT_SECRET` and `DATABASE_URL`. Those fallbacks are unsuitable for a shared deployment.

Upload handling does not enforce a maximum size or extension allow-list in `StorageService`.

## Environment configuration

| Variable | Role |
|----------|------|
| `PORT` | Listen port |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT signing and download HMAC |
| `FRONTEND_ORIGIN` | Comma-separated CORS origins |
| `PUBLIC_API_URL` | Base URL embedded in signed file links |
| `UPLOAD_DIR` | Evidence directory |
| Connector variables | Listed in the integrations document |

Names only. Values from a real environment must not be committed.
