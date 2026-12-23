# Deployment architecture

Infrastructure that is not declared in the repository is marked unverified. This document does not assume access to a production environment.

## What the repository shows

```mermaid
flowchart LR
  user[Browser]
  fe[Frontend build]
  api[NestJS process]
  pg[(PostgreSQL)]
  disk[UPLOAD_DIR]

  user --> fe
  fe -->|VITE_API_URL| api
  api --> pg
  api --> disk
```

| Component | Evidence in repository | Unverified |
|-----------|------------------------|------------|
| Frontend hosting | Vite/Nitro build; Lovable config comments mention Cloudflare as the default Nitro target | Actual production host, domain, and CDN |
| Admin hosting | Same frontend build; no separate admin deployable | Same as frontend |
| Backend hosting | `npm run start:prod` runs `node dist/main`; `nest deploy` script exists | Actual server, process manager, and region |
| Database hosting | `DATABASE_URL` | Provider, backups, and network rules |
| File hosting | Local `UPLOAD_DIR` | Whether production uses a persistent volume |

No Dockerfile, Compose file, CI workflow, Procfile, or platform manifest was found in `frontend/` or `backend/`.

## Build processes

Frontend:

```bash
cd frontend
npm install
npm run build
```

Backend:

```bash
cd backend
npm install
npm run build
npm run start:prod
```

The backend process must be able to read `sql/schema.sql` and `sql/seed.sql` at startup.

## Environment configuration

Frontend build-time: `VITE_API_URL` must be the public API origin.

Backend runtime: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_ORIGIN`, `PUBLIC_API_URL`, `UPLOAD_DIR`, plus optional connector variables.

`FRONTEND_ORIGIN` must list the deployed frontend origins. CORS is credentialed.

## Domain and API configuration

Local defaults in source and examples:

- Frontend README points the UI at `http://127.0.0.1:3001`
- Backend CORS example includes `http://localhost:8080` and `http://localhost:3000`
- Password reset default redirect is `http://localhost:8080/reset-password`

Production domains are not identified in the current repository. Requires confirmation.

## SSL

No certificate, reverse-proxy, or TLS configuration is present. TLS termination is unverified.

## CI/CD

No GitHub Actions or other pipeline files were found. The frontend and backend Git histories show merged pull requests, but the pipeline that produced those merges is not in the copied trees. Requires confirmation.

## Logging and monitoring

Application logging is console output. Password reset links are written to the API log, which is sensitive operational data. No metrics, tracing, or uptime check configuration is present. `@nestjs/observe` is unused.

## Backup and recovery

No backup job is defined. PostgreSQL and `UPLOAD_DIR` both need backups if the deployment stores real audit evidence. Procedure: not identified in the current repository. Requires confirmation.

## Deployment commands suggested by the code

These are the commands the repositories themselves document or script. They are not a verified production runbook.

1. Provide PostgreSQL and set `DATABASE_URL`.
2. Set a strong `JWT_SECRET`.
3. Build and start the API.
4. Build the frontend with the public API URL.
5. Serve the frontend build on an origin listed in `FRONTEND_ORIGIN`.

## Server requirements

Identifiable from docs and dependencies: Node.js 22+ for the API, PostgreSQL 16+, writable evidence directory, outbound HTTPS if live GitHub or Stripe collection is enabled. CPU, memory, and disk sizing are not identified. Requires confirmation.
