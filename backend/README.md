# GuardMint backend

Node.js API for the GuardMint audit workbench. It replaces the previous Supabase backend: authentication, organization-scoped data, evidence files, and read-only connector collection.

## Requirements

- Node.js 22+
- PostgreSQL 16+

## Setup

```bash
npm install
cp .env.example .env
```

Create the database user and database, then start the API. Schema and demo seed data are applied on startup.

```bash
# example local database
createuser guardmint
createdb -O guardmint guardmint
npm run start:dev
```

The API listens on `PORT` (default `3001`).

## Frontend

Point the GuardMint frontend at this API:

```bash
VITE_API_URL=http://127.0.0.1:3001
```

## Main routes

- `POST /auth/signup`, `POST /auth/login`, `GET /auth/user`, `PATCH /auth/user`
- `POST /auth/forgot-password`, `POST /auth/reset-password`
- `POST /data/query` for organization-scoped table reads and writes
- `POST /storage/evidence/upload`, `POST /storage/evidence/signed-url`, `POST /storage/evidence/remove`
- `GET /connectors/readiness`, `POST /connectors/collect`

Password reset links are written to the server log until an email provider is configured.

## Tests

```bash
npm test
npm run test:e2e
```
