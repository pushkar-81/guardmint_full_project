# GuardMint technical documentation

This package describes the GuardMint implementation as it exists in this repository. It is written for a new developer, technical lead, architect, or client who needs to understand the system without a walkthrough.

## How to read this package

1. [Project overview](01_PROJECT_OVERVIEW.md) — what the product is and which applications exist.
2. [System architecture](02_SYSTEM_ARCHITECTURE.md) — how the browser, API, database, files, and providers interact.
3. Application guides for the [frontend](frontend/FRONTEND_ARCHITECTURE.md), [administration surfaces](admin/ADMIN_ARCHITECTURE.md), and [backend](backend/BACKEND_ARCHITECTURE.md).
4. [API documentation](api/API_DOCUMENTATION.md) and the [gap analysis](api/API_GAPS_AND_DEPENDENCIES.md).

## Source analysed

| Item | Location in this repository | Original repository |
|------|-----------------------------|---------------------|
| Web application | `frontend/` | `Guardmint_Frontend` at commit `2b849d2` |
| API | `backend/` | `Guardmint_Backend` at commit `3d31d62` |
| Combined project repository named in the request | Not present as source | `guardmint_full_project` had no commits when analysed |

The combined repository URL supplied for this task contained no application files. Documentation is based on the two repositories that contain the implementation.

## Index

### Overview and architecture

| Document | Contents |
|----------|----------|
| [01_PROJECT_OVERVIEW.md](01_PROJECT_OVERVIEW.md) | Product purpose, applications, stack, roles, and workflow |
| [02_SYSTEM_ARCHITECTURE.md](02_SYSTEM_ARCHITECTURE.md) | Component communication, auth, data flow, and diagrams |

### Frontend

| Document | Contents |
|----------|----------|
| [frontend/FRONTEND_ARCHITECTURE.md](frontend/FRONTEND_ARCHITECTURE.md) | Stack, routing, state, auth, uploads, and build |
| [frontend/FRONTEND_CODEBASE_STRUCTURE.md](frontend/FRONTEND_CODEBASE_STRUCTURE.md) | Directories and important files |
| [frontend/FRONTEND_FEATURE_DOCUMENTATION.md](frontend/FRONTEND_FEATURE_DOCUMENTATION.md) | Screens, flows, validation, and API use |
| [frontend/FRONTEND_SETUP_GUIDE.md](frontend/FRONTEND_SETUP_GUIDE.md) | Install, environment, run, and build |

### Administration

GuardMint has no standalone admin application. These documents describe organization administration inside the workbench.

| Document | Contents |
|----------|----------|
| [admin/ADMIN_ARCHITECTURE.md](admin/ADMIN_ARCHITECTURE.md) | Admin surfaces, roles, and API use |
| [admin/ADMIN_CODEBASE_STRUCTURE.md](admin/ADMIN_CODEBASE_STRUCTURE.md) | Files that implement administration |
| [admin/ADMIN_FEATURE_DOCUMENTATION.md](admin/ADMIN_FEATURE_DOCUMENTATION.md) | Organization, team, rules, and policy screens |
| [admin/ADMIN_SETUP_GUIDE.md](admin/ADMIN_SETUP_GUIDE.md) | How to reach and exercise admin features locally |

### Backend and database

| Document | Contents |
|----------|----------|
| [backend/BACKEND_ARCHITECTURE.md](backend/BACKEND_ARCHITECTURE.md) | NestJS modules, auth, authorization, storage, connectors |
| [backend/BACKEND_CODEBASE_STRUCTURE.md](backend/BACKEND_CODEBASE_STRUCTURE.md) | Backend directories and files |
| [backend/BACKEND_FEATURE_DOCUMENTATION.md](backend/BACKEND_FEATURE_DOCUMENTATION.md) | Business rules and workflows |
| [backend/DATABASE_ARCHITECTURE.md](backend/DATABASE_ARCHITECTURE.md) | PostgreSQL schema, constraints, and seed data |
| [backend/BACKEND_SETUP_GUIDE.md](backend/BACKEND_SETUP_GUIDE.md) | Database, environment, and local API run |

### API

| Document | Contents |
|----------|----------|
| [api/API_DOCUMENTATION.md](api/API_DOCUMENTATION.md) | API style, envelopes, status codes, and inventory |
| [api/API_AUTHENTICATION.md](api/API_AUTHENTICATION.md) | JWT, guards, and public routes |
| [api/API_ENDPOINTS.md](api/API_ENDPOINTS.md) | Every mounted endpoint and the unmounted users scaffold |
| [api/API_REQUEST_RESPONSE_EXAMPLES.md](api/API_REQUEST_RESPONSE_EXAMPLES.md) | Request and response examples from the implementation |
| [api/API_GAPS_AND_DEPENDENCIES.md](api/API_GAPS_AND_DEPENDENCIES.md) | Contract mismatches and missing behaviour |

### Integrations, deployment, and maintenance

| Document | Contents |
|----------|----------|
| [integrations/THIRD_PARTY_INTEGRATIONS.md](integrations/THIRD_PARTY_INTEGRATIONS.md) | GitHub, Stripe, Lovable auth, and declared providers |
| [deployment/DEPLOYMENT_ARCHITECTURE.md](deployment/DEPLOYMENT_ARCHITECTURE.md) | What the repository shows about hosting, and what it does not |
| [maintenance/TROUBLESHOOTING.md](maintenance/TROUBLESHOOTING.md) | Setup and runtime failures grounded in the code |
| [maintenance/KNOWN_ISSUES.md](maintenance/KNOWN_ISSUES.md) | Gaps, debt, and unresolved behaviour |
| [DOCUMENTATION_COMPLETION_REPORT.md](DOCUMENTATION_COMPLETION_REPORT.md) | Coverage, counts, and remaining gaps |

## Conventions

- File paths are relative to this repository (`frontend/...`, `backend/...`).
- "Not identified in the current repository. Requires confirmation." marks facts that the source does not establish.
- Secret values are omitted. Only environment variable names are listed.
- HTTP examples use placeholder tokens and synthetic identifiers from the seed data.
