# Known issues

Discovered from source during documentation. Severity is an engineering judgement for maintainers, not a tracked ticket priority.

## Product and contract

| Issue | Evidence | Effect |
|-------|----------|--------|
| No standalone admin application | No admin routes or package | Admin docs describe Settings and roles instead |
| Combined project repository was empty | `guardmint_full_project` had no commits | Source of truth is the two application repositories copied into this tree |
| OAuth buttons cannot create a Node session | Lovable token passed to `/auth/user` | Google/Lovable sign-in fails against this API |
| Password reset is log-only | `console.log` in `AuthService.requestReset` | Reset depends on log access; logs contain secrets |
| Duplicate signup hides the conflict | Zero UUID response | Clients must special-case the payload |
| Catalogue disagrees with live collectors | GitHub and Stripe marked `planned` in `catalog.ts` | UI understates implemented collection |
| Notification settings are not persisted | Settings toast | Preference loss on reload |
| Privacy and terms are drafts | Route copy | Not production legal text |
| Logout does not revoke JWTs | `POST /auth/logout` no-op; frontend does not call it | Stolen tokens remain valid until expiry |

## Authorization and data

| Issue | Evidence | Effect |
|-------|----------|--------|
| `organization_members.user_id` has no FK | `backend/sql/schema.sql` | Membership can reference a missing user |
| Boot schema does not migrate existing tables | `CREATE TABLE IF NOT EXISTS` | Column additions need a manual process that is not in the repo |
| Audit-request API limits exceed CHECK constraints | `insertAuditRequest` vs schema | Some accepted API payloads fail in PostgreSQL |
| Access records are immutable | `assertWrite` | Corrections require delete and re-import, if the UI exposes delete |
| Health check ignores dependencies | `AppService.getHello` | Orchestrators can treat a DB-less process as healthy |

## Security and operations

| Issue | Evidence | Effect |
|-------|----------|--------|
| Development fallbacks for JWT secret and database URL | `AuthService`, `StorageService`, `DbService` | A misconfigured host can start with known defaults |
| Reset links logged in full | Auth service | Log readers can reset passwords |
| Upload has no size limit in storage service | `StorageService.upload` | Large uploads can exhaust disk or memory |
| Signed URLs are bearer links | HMAC query download | URL leakage grants short-lived file access |
| Connector readiness reveals missing secret names to any signed-in user | Readiness endpoint | Low sensitivity, but broader than operator-only |
| CORS allows any origin if `FRONTEND_ORIGIN` is unset | `origin: true` | Unsafe default for a public deployment |
| Evidence files live on local disk | `UPLOAD_DIR` | Multi-instance deploys do not share files without extra infrastructure |

## Incomplete implementation

| Issue | Evidence |
|-------|----------|
| AWS, Salesforce, Zendesk, HubSpot live collection | Handshake-not-completed message |
| Connector collect does not update `connections` | `ConnectorsService.persist` |
| Users module scaffold | Unmounted placeholder CRUD |
| Frontend server connector helpers unused | `credentials.server.ts`, `github.server.ts` |
| Historical Drizzle migrations diverge from the live schema process | Frontend `drizzle/` vs backend `sql/schema.sql` |
| Backend tests cover health and scaffold only | No auth, data, storage, or connector tests |
| `@nestjs/observe` unused | Dependency only |

## Deprecated or leftover material

- Supabase-shaped client and types remain after the Node replacement. They are the active client, not dead code, but names such as `Functions.can_operate` describe the old database API.
- `frontend/drizzle` is historical relative to the running API.
- Nest users scaffold is leftover starter code.

## Unresolved questions

- Production hosting, domains, TLS, backups, and CI are not identified in the current repository. Requires confirmation.
- Whether Lovable hosting still serves the frontend independently of this API is not identified in the current repository. Requires confirmation.
- Whether a platform operator role was intended outside organization `admin` is not identified. Requires confirmation.
