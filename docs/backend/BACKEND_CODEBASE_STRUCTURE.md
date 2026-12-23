# Backend codebase structure

Root: `backend/`.

## Top level

| Path | Responsibility |
|------|----------------|
| `src/main.ts` | Process entry, env load, CORS, listen |
| `src/app.module.ts` | Module composition |
| `src/app.controller.ts` | `GET /` and `GET /health` |
| `src/app.service.ts` | Health payload |
| `sql/schema.sql` | Live PostgreSQL schema |
| `sql/seed.sql` | Demo organization, rules, and demo case |
| `.env.example` | Local variable names and non-secret local defaults |
| `nest-cli.json` | Nest CLI |
| `test/app.e2e-spec.ts` | Health e2e test |
| `package.json` | Scripts and dependencies |

## Auth

| File | Responsibility |
|------|----------------|
| `src/auth/auth.module.ts` | Wires controller, service, guards |
| `src/auth/auth.controller.ts` | `/auth` routes |
| `src/auth/auth.service.ts` | Signup, login, JWT, reset |
| `src/auth/auth.guard.ts` | Required and optional Bearer guards |
| `src/auth/auth.types.ts` | User and session shapes |

## Data

| File | Responsibility |
|------|----------------|
| `src/data/data.controller.ts` | `POST /data/query` |
| `src/data/data.service.ts` | Query execution and authorization |
| `src/data/access.ts` | Membership and role helpers |
| `src/data/query.types.ts` | Request and result types |

## Database

| File | Responsibility |
|------|----------------|
| `src/db/db.module.ts` | Global DB module |
| `src/db/db.service.ts` | Pool, migrate on boot |
| `src/db/tables.ts` | Exposed tables and columns |

## Storage

| File | Responsibility |
|------|----------------|
| `src/storage/storage.controller.ts` | Upload, signed URL, remove, signed download |
| `src/storage/storage.service.ts` | Filesystem and HMAC |

## Connectors

| File | Responsibility |
|------|----------------|
| `src/connectors/connectors.controller.ts` | Readiness and collect |
| `src/connectors/connectors.service.ts` | Authorization, live pulls, persistence |
| `src/connectors/credentials.ts` | Secret presence checks |
| `src/connectors/github-token.ts` | GitHub App installation token |
| `src/connectors/lib/*` | Registry, allow-list, scopes, mapping, checksum, importer helpers |

## Unmounted scaffold

| File | Responsibility |
|------|----------------|
| `src/users/*` | Nest starter CRUD. Not imported by `AppModule`. Placeholder service methods. Empty DTOs. |

## Tests

| File | Coverage |
|------|----------|
| `src/app.controller.spec.ts` | Health payload |
| `src/users/*.spec.ts` | Scaffold existence |
| `test/app.e2e-spec.ts` | `GET /health` against a booted app, which runs database migrate |
