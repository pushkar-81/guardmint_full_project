# API documentation

Base URL for local development: `http://127.0.0.1:3001`. There is no `/api` prefix and no URL version.

Related: [authentication](API_AUTHENTICATION.md), [endpoints](API_ENDPOINTS.md), [examples](API_REQUEST_RESPONSE_EXAMPLES.md), [gaps](API_GAPS_AND_DEPENDENCIES.md).

## Style

The API is REST for auth, storage, connectors, and health. Business data uses one query endpoint, `POST /data/query`, whose body describes a table operation.

No Swagger or OpenAPI document is present in `backend/` or `frontend/`. There is nothing to diff against an official spec. The inventory below is taken from Nest route decorators in modules imported by `backend/src/app.module.ts`.

## Response envelopes

| Family | Success | Failure |
|--------|---------|---------|
| Health | `{ ok: true, service: "guardmint" }` | Not applicable in the controller |
| Signup | `{ user, session, error }` | Same shape with `error` set, usually HTTP 200 |
| Login / reset | `{ session, error }` | Same shape, usually HTTP 200 |
| `GET /auth/user` | `{ data: { user }, error: null }` | HTTP 401 if the guard rejects |
| Data query | `{ data, error: null }` | `{ data: null, error: { message } }` with HTTP 200 |
| Storage JSON routes | `{ data, error }` | Error object, usually HTTP 200; missing token is 401 |
| Signed file | Raw bytes | HTTP 400 |
| Connector readiness | Array of readiness objects | HTTP 401 |
| Connector collect | Collection result plus `evidenceId` | HTTP 401, or HTTP 500 when the service throws |

## Common headers

| Header | When |
|--------|------|
| `Content-Type: application/json` | JSON bodies |
| `Authorization: Bearer <token>` | Guarded routes |
| Multipart form | Evidence upload, fields `file` and `path` |

## Status codes actually produced

| Code | Where |
|------|-------|
| 200 | Default Nest success, including many application errors |
| 201 | Not set explicitly; Nest POST defaults may still apply depending on framework defaults. Controllers return plain objects. Observed client code treats OK responses as success. |
| 400 | `GET /storage/evidence/file` failures |
| 401 | `AuthGuard` rejection |
| 500 | Uncaught errors, including some connector authorization failures |

Do not assume REST 404/403/422 conventions. They are not implemented as a consistent API policy.

## Inventory

### Implemented and mounted

| Method | Path | Auth |
|--------|------|------|
| GET | `/` | Public |
| GET | `/health` | Public |
| POST | `/auth/signup` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/logout` | Public |
| GET | `/auth/user` | Bearer |
| GET | `/auth/session` | Bearer |
| PATCH | `/auth/user` | Bearer |
| POST | `/auth/forgot-password` | Public |
| POST | `/auth/reset-password` | Public |
| POST | `/data/query` | Optional Bearer |
| POST | `/storage/evidence/upload` | Bearer |
| POST | `/storage/evidence/signed-url` | Bearer |
| POST | `/storage/evidence/remove` | Bearer |
| GET | `/storage/evidence/file` | Signed query |
| GET | `/connectors/readiness` | Bearer |
| POST | `/connectors/collect` | Bearer |

### Present in source but not mounted

| Method | Path | Status |
|--------|------|--------|
| POST | `/users` | Disabled: `UsersModule` is not imported |
| GET | `/users` | Disabled |
| GET | `/users/:id` | Disabled |
| PATCH | `/users/:id` | Disabled |
| DELETE | `/users/:id` | Disabled |

These handlers return placeholder strings and are not part of the running API.

### Deprecated

No route is marked deprecated in source.

### README drift

`backend/README.md` omits `GET /`, `GET /health`, `POST /auth/logout`, `GET /auth/session`, and `GET /storage/evidence/file`. Those routes are implemented.

## Data query tables

Exposed tables: `organizations`, `profiles`, `organization_members`, `audit_cases`, `agents`, `systems`, `connections`, `evidence`, `access_records`, `approval_controls`, `audit_rules`, `findings`, `finding_comments`, `report_revisions`, `reviews`, `remediation_items`, `audit_events`, `audit_requests`.

Not exposed: `users`, `password_reset_tokens`.
