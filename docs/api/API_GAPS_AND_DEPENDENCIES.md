# API gaps and dependencies

This list is limited to mismatches and missing behaviour found in the current source. It does not invent product requirements.

## Frontend features without a matching backend API

| Feature | Expected from the UI | Current implementation | Missing dependency | Impact | Recommended action | Owner |
|---------|----------------------|------------------------|--------------------|--------|--------------------|-------|
| Google / Lovable sign-in | OAuth buttons on `/auth` call `api.auth.setSession` and then `GET /auth/user` | Node API verifies only GuardMint JWTs | Token exchange or removal of the buttons | OAuth sign-in cannot establish a Node session | Implement a verified exchange, or hide the buttons until the API supports them | Frontend and backend |
| Notification preferences | Settings toggles | Session-only toast | Persistence API | Preferences do not survive reload | Add storage only if product owners confirm the requirement | Frontend; backend if persistence is required |
| Password reset email | Forgot-password page tells the user to check delivery | API logs the link | Mail provider | Users cannot receive the link unless they can read API logs | Add a mail integration or change the UI copy | Backend and frontend |
| Email confirmation after signup | Auth page can show a "check your email" state when `session` is null | Successful signup returns a session immediately | Confirmation flow | The confirmation branch is leftover client behaviour | Align the client with the API response | Frontend |

## Admin features without backend APIs

| Feature | Current implementation | Gap | Owner |
|---------|------------------------|-----|-------|
| Invite a teammate by email | Settings manages membership rows; no invite endpoint exists | No mail or invite token API | Backend, if invites are required. Requires confirmation. |
| Platform admin console | Not present | No cross-tenant admin API | Not identified as implemented |

Organization profile and role management do have API support through `/data/query`.

## Incomplete APIs

| API | Current behaviour | Gap |
|-----|-------------------|-----|
| `POST /connectors/collect` for AWS, Salesforce, Zendesk, HubSpot | Returns a failed result when secrets exist | Live handshake is not implemented |
| `POST /auth/logout` | Returns success and does nothing | No token revocation |
| `GET /health` | Returns process identity | Does not check PostgreSQL or disk |
| Users CRUD | Source exists | Module is not mounted; handlers are placeholders |

## Missing request or response fields

| Area | Detail |
|------|--------|
| Connector readiness | Returns missing environment variable names. Acceptable for operators; do not log those responses into public channels. |
| Data query filters | Equality only. The client builder used by the UI only sends `eq`, so the current screens match this limitation. |
| Signup duplicate | Response omits an error field value, so clients must infer the duplicate from the zero UUID and empty identities. |

## Missing validation

| Area | Detail |
|------|--------|
| Global Nest validation | No `ValidationPipe` |
| Evidence upload | No size or MIME allow-list in `StorageService` |
| Audit request | API checks are wider than `audit_requests` CHECK constraints (`name` 200 vs 120, email 320 vs 255, company 200 vs 160, role 200 vs 120, agent count 50 vs 40, message 5000 vs 2000) |
| Data query | Body is trusted as `DataQuery` without schema validation beyond service checks |

## Missing authentication or authorization

| Area | Detail |
|------|--------|
| Signed file download | Intentionally unauthenticated if the HMAC is valid. Anyone with the URL can download until expiry. Default lifetime requested by the UI is 10 seconds. |
| Connector readiness | Any authenticated user can see which connector secrets are missing, including users who are only viewers. |
| Logout | No authentication required and no revocation. |

No mounted business-data route was found that skips organization checks, except the public audit-request insert.

## Inconsistent responses

- Auth, data, and storage JSON routes often use HTTP 200 for application errors.
- Guards use HTTP 401.
- Signed download uses HTTP 400.
- Connector collect throws HTTP 500 for some authorization failures.
- Connector readiness returns a bare array; other routes return envelopes.
- Frontend `collectConnectorEvidence` treats non-OK HTTP as failure, while many data errors arrive as HTTP 200 with `error` set. The query builder handles that second pattern; the collect helper does not use the query builder.

## Hardcoded or mocked responses

- Demo connector connect in the UI simulates authorization and writes `connections.is_demo = true`.
- Seed data provides a full demo case.
- Users service methods return placeholder strings and are not mounted.
- Health response is a constant object.

## Unimplemented business logic

- Live collection does not update `connections.status` or `last_collected_at`.
- Password reset tokens are not cleaned up after expiry.
- Schema apply on boot does not migrate existing tables.
- Frontend catalogue marks GitHub and Stripe as `planned`, while the API can collect them when secrets exist.
- `frontend/src/lib/connectors/collect.ts` is tested in the frontend but live collection runs on the API.

## Frontend and backend contract mismatches

| Topic | Frontend | Backend |
|-------|----------|---------|
| OAuth session | Stores provider access token and calls `/auth/user` | Accepts only GuardMint JWT |
| Sign out | Local only | Logout route unused |
| Session refresh | Uses stored session and `/auth/user` | `/auth/session` unused |
| GitHub / Stripe availability | Catalogue `planned` | Collect implemented |
| Duplicate signup | Looks for empty identities | Returns zero UUID and empty identities |
| Reset delivery | User-facing email expectation on the forgot-password flow | Log only |
| Report second review | Writes `second_reviewed_by` | Column exists on Node schema and allow-list |

## Swagger comparison

No Swagger or OpenAPI file was found. Comparison is not possible.
