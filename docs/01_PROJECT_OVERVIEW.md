# Project overview

## Introduction

GuardMint is an audit-only product for reviewing access held by AI agents and service identities. Operators collect evidence, map access, run a fixed rule set, and ask a reviewer to sign off a report. The product records findings and remediation tracking. It does not change permissions in customer systems and does not execute remediation.

The implementation is split across two applications:

- `frontend/` — a TanStack Start web application that serves the public site and the signed-in workbench.
- `backend/` — a NestJS HTTP API that owns authentication, organization-scoped data, evidence files, and read-only connector collection.

A third repository named for the full project was empty at analysis time. See [README.md](README.md).

## Objectives

The source and project rules in `frontend/AGENTS.md` and `frontend/roadmap.md` establish these objectives:

- Let a signed-in user create an organization and an audit case.
- Capture agents, in-scope systems, evidence, access records, and approval controls.
- Propose findings from rules GM-01 through GM-09.
- Keep reviewer decisions separate from operator collection.
- Produce an approved report snapshot that can be exported as PDF or CSV.
- Collect provider evidence only through read-only calls.

## Applications and modules

| Application | Present? | Responsibility |
|-------------|----------|----------------|
| Public website | Yes, inside `frontend/` | Landing, legal drafts, audit request form, printable product deck |
| Signed-in workbench | Yes, inside `frontend/` | Cases, evidence, findings, reports, integrations, settings |
| Standalone admin panel | No | Administration is Settings plus role checks in the API |
| Backend API | Yes, `backend/` | Auth, data query, storage, connectors |
| Database | Yes, PostgreSQL schema in `backend/sql/schema.sql` | Persistent audit data and accounts |
| Background workers | No | Not identified in the current repository. Requires confirmation. |

## Technology stack

| Layer | Technology | Version evidence |
|-------|------------|------------------|
| Web UI | React | `^19.2.0` in `frontend/package.json` |
| Web framework | TanStack Start / TanStack Router | `@tanstack/react-start` `1.168.61`, `@tanstack/react-router` `1.170.42` |
| Web styling | Tailwind CSS | `^4.3.5` |
| Web data cache | TanStack Query | `^5.101.1` |
| Web build | Vite | `8.1.7` |
| API framework | NestJS | `@nestjs/common` `^12.0.1` |
| API runtime | Node.js | Backend README requires Node.js 22+ |
| Database | PostgreSQL | Backend README requires PostgreSQL 16+; driver `pg` `^8.23.1` |
| Passwords | bcryptjs | `^3.0.3` |
| Sessions | JSON Web Tokens | `jsonwebtoken` `^9.0.3` |

Exact resolved versions are in `frontend/package-lock.json` and `backend/package-lock.json`. The ranges above are the declared dependencies.

## Frontend overview

The web application is a file-based TanStack Router app. Public routes cover marketing, sign-in, password reset, a lead form, draft legal pages, and a print-only presentation. Signed-in routes live under `/app` and are wrapped by `frontend/src/routes/_authenticated/route.tsx`.

The browser talks to the API with a Supabase-shaped client in `frontend/src/integrations/api/client.ts`. Almost all reads and writes go through `POST /data/query`. Details: [frontend/FRONTEND_ARCHITECTURE.md](frontend/FRONTEND_ARCHITECTURE.md).

## Admin panel overview

No `/admin` route, admin package, or separate admin deployable exists. Organization administrators use `/app/settings` to edit a non-demo organization and manage member roles. The API enforces those actions in `backend/src/data/data.service.ts`. Details: [admin/ADMIN_ARCHITECTURE.md](admin/ADMIN_ARCHITECTURE.md).

## Backend overview

`backend/src/main.ts` starts NestJS, enables CORS, and listens on `PORT` (default `3001`). On startup, `DbService` applies `backend/sql/schema.sql` and `backend/sql/seed.sql`.

Mounted modules:

- Authentication (`/auth`)
- Generic data query (`/data/query`)
- Evidence files (`/storage/evidence`)
- Connectors (`/connectors`)
- Health (`/`, `/health`)

`UsersModule` exists as Nest scaffold code and is not imported by `AppModule`, so `/users` is not served.

## Database overview

PostgreSQL stores accounts, organizations, memberships, audit cases, evidence metadata, findings, reports, and the public audit-request table. Authorization that previously lived in database row-level security is enforced in the API. The frontend still contains historical Drizzle migrations under `frontend/drizzle/`; the running API does not execute those files. The live schema is `backend/sql/schema.sql`. Details: [backend/DATABASE_ARCHITECTURE.md](backend/DATABASE_ARCHITECTURE.md).

## External integrations

| Integration | Status in this build |
|-------------|----------------------|
| PostgreSQL | Required |
| Local filesystem evidence store | Implemented |
| GitHub App read-only collection | Implemented when credentials are present |
| Stripe restricted-key account read | Implemented when a restricted key is present |
| AWS, Salesforce, Zendesk, HubSpot | Readiness checks exist; live handshake is not completed |
| Lovable / Google OAuth on the sign-in page | UI present; the Node API verifies only GuardMint JWTs |
| Email delivery | Not implemented; reset links are written to the API log |
| Payments for the product itself | Not implemented |

Details: [integrations/THIRD_PARTY_INTEGRATIONS.md](integrations/THIRD_PARTY_INTEGRATIONS.md).

## User roles

Roles are stored per organization in `organization_members.role`.

| Role | Meaning in the implementation |
|------|-------------------------------|
| `admin` | Manage organization profile and members; also satisfies operate and review checks |
| `operator` | Create and edit cases, evidence, access, and collection |
| `reviewer` | Accept evidence, decide findings, approve reports, close remediation |
| `viewer` | Membership that can read organization data; write checks fail |

A new account is added to the seeded demo organization as `viewer`. Creating an organization grants the creator `admin` and `operator`.

## High-level workflow

```mermaid
flowchart TD
  visitor[Visitor] --> landing[Public site]
  landing --> auth[Sign up or sign in]
  auth --> demo[Demo organization as viewer]
  auth --> org[Create organization]
  org --> case[Create audit case]
  case --> evidence[Upload or collect evidence]
  evidence --> rules[Run rules in the browser]
  rules --> review[Reviewer decides findings]
  review --> report[Reviewer approves report]
  report --> export[Export approved PDF or CSV]
```

## Application dependencies

| From | To | Dependency |
|------|----|------------|
| Frontend | Backend | `VITE_API_URL`, default `http://127.0.0.1:3001` |
| Backend | PostgreSQL | `DATABASE_URL` |
| Backend | Local disk | `UPLOAD_DIR` |
| Backend | GitHub or Stripe | Optional connector environment variables |
| Frontend | Lovable auth SDK | Sign-in page OAuth buttons |

The frontend does not open a database connection at runtime. Drizzle configuration is leftover migration tooling and is not part of the request path.
