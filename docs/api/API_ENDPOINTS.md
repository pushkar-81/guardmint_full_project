# API endpoints

Every mounted route is listed from controller decorators. Field lists match the controller body types and the service checks. Examples are in [API_REQUEST_RESPONSE_EXAMPLES.md](API_REQUEST_RESPONSE_EXAMPLES.md).

Base URL: API origin, locally `http://127.0.0.1:3001`.

## GET /

| Item | Value |
|------|-------|
| Purpose | Service identity |
| Auth | None |
| Roles | None |
| Headers | None required |
| Path / query / body | None |
| Success | HTTP 200 `{ "ok": true, "service": "guardmint" }` |
| Errors | None defined in the controller |
| Controller | `backend/src/app.controller.ts` `getHello` |
| Service | `AppService.getHello` |
| Database | None |
| Consumers | Not called by the frontend client analysed |

## GET /health

Same handler result as `GET /`. Used by `backend/test/app.e2e-spec.ts`. Does not probe PostgreSQL.

## POST /auth/signup

| Item | Value |
|------|-------|
| Purpose | Create an account and session |
| Auth | None |
| Body | `email` string optional at the type level; `password` string; `full_name` string optional |
| Validation | Email trimmed and lowercased; password length at least 8 |
| Success | HTTP 200 `{ user, session, error: null }` |
| Errors | HTTP 200 with `error.message` when email or password is invalid. Duplicate email returns a zero UUID user, `session: null`, `error: null` |
| Controller / service | `AuthController.signUp` → `AuthService.signUp` |
| Database | `users`, `profiles`, `organization_members` |
| Consumers | `frontend/src/routes/auth.tsx` via `api.auth.signUp` |

## POST /auth/login

| Item | Value |
|------|-------|
| Purpose | Issue a session |
| Auth | None |
| Body | `email`, `password` |
| Success | `{ session, error: null }` |
| Errors | `{ session: null, error: { message: "Invalid login credentials" } }` |
| Controller / service | `AuthController.login` → `AuthService.signIn` |
| Database | `users` |
| Consumers | `/auth` |

## POST /auth/logout

| Item | Value |
|------|-------|
| Purpose | Acknowledge logout |
| Auth | None |
| Body | None |
| Success | `{ "error": null }` |
| Side effects | None; JWT is not revoked |
| Consumers | Frontend `signOut` clears local storage and does not call this route |

## GET /auth/user

| Item | Value |
|------|-------|
| Purpose | Return the current user |
| Auth | Bearer required |
| Success | `{ data: { user }, error: null }` |
| Errors | HTTP 401 |
| Database | `users` |
| Consumers | Auth gate, session hook, profile flows |

## GET /auth/session

| Item | Value |
|------|-------|
| Purpose | Issue a fresh session payload for the current user |
| Auth | Bearer required |
| Success | `{ data: { session }, error: null }` |
| Errors | HTTP 401 |
| Consumers | Not called by the frontend client analysed |

## PATCH /auth/user

| Item | Value |
|------|-------|
| Purpose | Change the signed-in user's password |
| Auth | Bearer required |
| Body | `password` required; `current_password` optional |
| Validation | New password at least 8 characters; optional current password must match; new password must differ |
| Success | `{ data: { user }, error: null }` |
| Errors | HTTP 401, or HTTP 200 with `error.message` |
| Database | `users` |
| Consumers | `/app/profile` |

## POST /auth/forgot-password

| Item | Value |
|------|-------|
| Purpose | Create a reset token |
| Auth | None |
| Body | `email`; `redirectTo` optional, default `http://localhost:8080/reset-password` |
| Success | Always `{ data: {}, error: null }` |
| Side effects | Inserts `password_reset_tokens` and logs the URL when the email exists |
| Consumers | `/forgot-password` |

## POST /auth/reset-password

| Item | Value |
|------|-------|
| Purpose | Set a new password from a reset token |
| Auth | None; token in body |
| Body | `token`, `password` |
| Success | `{ session, error: null }` |
| Errors | Expired or unknown token; password rule failures |
| Database | `password_reset_tokens`, `users` |
| Consumers | `/reset-password` |

## POST /data/query

| Item | Value |
|------|-------|
| Purpose | Organization-scoped table read or write |
| Auth | Optional Bearer. Required except public `audit_requests` insert |
| Roles | Depends on table and action; see [backend features](../backend/BACKEND_FEATURE_DOCUMENTATION.md) |
| Body | See below |
| Success | `{ data, error: null }` |
| Errors | HTTP 200 `{ data: null, error: { message } }` for validation, authorization, and unknown table or action |
| Controller / service | `DataController.query` → `DataService.run` |
| Consumers | Nearly every workbench screen through `api.from` |

### Request fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `table` | string | Yes | Must be an exposed table |
| `action` | string | Yes | `select`, `insert`, `update`, `delete`, `upsert` |
| `columns` | string | No | `*` or comma-separated allow-listed columns |
| `filters` | array | No | `{ column, value }` equality filters only |
| `orders` | array | No | `{ column, ascending? }` |
| `values` | object or array | For writes | Row or rows |
| `onConflict` | string | No | Upsert conflict columns, default `id` |
| `ignoreDuplicates` | boolean | No | Keep the existing row |
| `returning` | boolean | No | Whether write responses include rows |
| `single` | `single`, `maybe`, or null | No | Cardinality of the result |

Filters support equality only. There is no `in`, `like`, or range operator in `DataService.applyFilters`.

Writable columns are the allow-list in `backend/src/db/tables.ts`. Unknown columns fail.

## POST /storage/evidence/upload

| Item | Value |
|------|-------|
| Purpose | Store an evidence file |
| Auth | Bearer |
| Roles | Operator or admin of the organization id in the first path segment |
| Body | Multipart `file` and `path` |
| Success | `{ data: { path }, error: null }` |
| Errors | HTTP 401, or HTTP 200 with `error.message` |
| Storage | `UPLOAD_DIR` plus a `.type` sidecar |
| Consumers | `EvidencePanel` |

## POST /storage/evidence/signed-url

| Item | Value |
|------|-------|
| Purpose | Create a short-lived download URL |
| Auth | Bearer |
| Roles | Any member of the organization in the path |
| Body | `path` required; `expiresIn` optional, default 10 seconds |
| Success | `{ data: { signedUrl }, error: null }` |
| Consumers | Evidence download |

## POST /storage/evidence/remove

| Item | Value |
|------|-------|
| Purpose | Delete evidence files |
| Auth | Bearer |
| Roles | Operator or admin |
| Body | `paths` string array |
| Success | `{ data: {}, error: null }` |
| Consumers | Evidence delete |

## GET /storage/evidence/file

| Item | Value |
|------|-------|
| Purpose | Download a previously signed file |
| Auth | Query HMAC, not Bearer |
| Query | `path`, `exp`, `sig` |
| Success | File bytes with stored content type |
| Errors | HTTP 400 |
| Consumers | Browser navigation to the signed URL |

## GET /connectors/readiness

| Item | Value |
|------|-------|
| Purpose | Report whether connector secrets are configured |
| Auth | Bearer |
| Roles | Any authenticated user |
| Success | Array of `{ key, name, status, missingSecrets, authType, readScopes }` |
| Response wrapper | None; not `{ data, error }` |
| Consumers | `ConnectorCollectPanel` |

`missingSecrets` contains environment variable names, not secret values.

## POST /connectors/collect

| Item | Value |
|------|-------|
| Purpose | Run a read-only collection into a non-demo case |
| Auth | Bearer |
| Roles | Operator or admin of `orgId` |
| Body | `connectorKey`, `orgId`, `caseId` required; `environment` and `grantedScopes` optional |
| Success | Collection result plus `evidenceId` |
| Errors | HTTP 401; thrown role, case, or demo errors become HTTP 500; missing secrets return a failed collection object |
| Database | `audit_cases`, `agents`, `evidence`, `access_records`, `audit_events` |
| Consumers | `ConnectorCollectPanel` |

## Unmounted users routes

`backend/src/users/users.controller.ts` declares standard CRUD under `/users`. `UsersModule` is absent from `AppModule`, so these routes are disabled. They are scaffold code, not a supported API. Account management uses `/auth` and `/data/query`.
