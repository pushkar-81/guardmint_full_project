# Backend setup guide

## Prerequisites

- Node.js 22 or newer (`backend/README.md`)
- PostgreSQL 16 or newer
- npm

## Installation

```bash
cd backend
npm install
cp .env.example .env
```

## Environment variables

| Variable | Required for local run | Notes |
|----------|------------------------|-------|
| `PORT` | No | Default `3001` |
| `DATABASE_URL` | Yes for a non-default database | Code falls back to a local URL if unset |
| `JWT_SECRET` | Yes outside throwaway local use | Code falls back to a development default if unset |
| `FRONTEND_ORIGIN` | Yes when the browser origin is not the default CORS behaviour | Comma-separated |
| `PUBLIC_API_URL` | Recommended | Used in signed download URLs |
| `UPLOAD_DIR` | No | Default `./uploads/evidence` |

Optional connector variables are listed in [integrations](../integrations/THIRD_PARTY_INTEGRATIONS.md). Leave them unset unless you are testing live collection.

Replace example secrets before any shared deployment. Do not commit `.env`.

## Database configuration

Create a role and database that match `DATABASE_URL`. Example from the backend README:

```bash
createuser guardmint
createdb -O guardmint guardmint
```

Set a password that matches the connection string. The schema and seed run automatically when the API starts. There is no separate migrate command.

## Seed data

`sql/seed.sql` runs on boot. It creates the demo organization, rules, and demo case. It does not create login accounts.

## Local execution

```bash
npm run start:dev
```

Confirm `GET http://127.0.0.1:3001/health` returns the health object.

## Production-style start

```bash
npm run build
npm run start:prod
```

The process must be started with the working directory and `sql/` files available, because `DbService` reads `sql/schema.sql` relative to the compiled output.

## Tests

```bash
npm test
npm run test:e2e
```

The e2e test boots `AppModule`, which connects to PostgreSQL and runs migrate.

## Troubleshooting

| Symptom | Check |
|---------|-------|
| API exits on boot | `DATABASE_URL` and PostgreSQL availability |
| Browser calls fail CORS | `FRONTEND_ORIGIN` |
| Uploads disappear after restart | `UPLOAD_DIR` points at ephemeral disk |
| Reset link never arrives by email | Expected: the link is written to the API log |

See [troubleshooting](../maintenance/TROUBLESHOOTING.md).
