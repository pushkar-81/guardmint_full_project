# System architecture

## Complete architecture

GuardMint is a browser application plus a single NestJS API. The API is the only component that reads or writes PostgreSQL and the evidence directory.

```mermaid
flowchart LR
  browser[Frontend application]
  api[NestJS API]
  db[(PostgreSQL)]
  disk[Evidence directory]
  gh[GitHub API]
  stripe[Stripe API]
  lovable[Lovable auth SDK]

  browser -->|HTTPS JSON and multipart| api
  browser -.->|OAuth buttons on sign-in page| lovable
  api -->|SQL via pg Pool| db
  api -->|read and write files| disk
  api -->|read-only GET| gh
  api -->|read-only GET| stripe
```

There is no separate admin service. Settings screens in the same frontend call the same API.

## Frontend-to-backend communication

The client base URL is `VITE_API_URL`, then `API_URL`, then `http://127.0.0.1:3001` (`frontend/src/integrations/api/client.ts`).

| Concern | Pattern |
|---------|---------|
| Session | `Authorization: Bearer <jwt>` from `localStorage` key `guardmint.session` |
| Account reads and writes | REST under `/auth` |
| Business data | `POST /data/query` with a table, action, filters, and values |
| Files | Multipart upload and JSON signed-URL requests under `/storage/evidence` |
| Connectors | `GET /connectors/readiness` and `POST /connectors/collect` |

The data client imitates a Supabase query builder (`api.from(table).select().eq(...)`) and translates it into one POST body.

## Admin-to-backend communication

Admin actions use the same client:

- Update `organizations` when the caller is an admin of a non-demo organization.
- Insert or delete `organization_members`.
- Read `audit_rules` and `profiles`.

The API rejects these writes when the role check fails. The UI hides some controls, but `frontend/AGENTS.md` states that UI checks are convenience only.

## Backend-to-database communication

`backend/src/db/db.service.ts` creates a `pg` pool from `DATABASE_URL`. Query helpers use positional parameters. Table and column names are taken from the allow-list in `backend/src/db/tables.ts`, not from raw client SQL.

On module init the service runs the full schema file and the seed file. Both are written to be re-runnable (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`).

## Authentication flow

```mermaid
sequenceDiagram
  participant UI as Browser
  participant API as NestJS API
  participant DB as PostgreSQL

  UI->>API: POST /auth/login {email, password}
  API->>DB: SELECT user and password_hash
  API-->>UI: session {access_token, user}
  UI->>UI: Store guardmint.session
  UI->>API: GET /auth/user with Bearer token
  API->>API: Verify JWT and load user
  API-->>UI: {data: {user}}
```

Signup hashes the password with bcrypt cost 10, creates a profile, and adds the user to the demo organization as `viewer`. The JWT lasts 7 days and carries `sub` and `email`.

Password reset creates a random token, stores its SHA-256 hash for one hour, and logs the reset URL. No mail provider is configured.

Logout on the server is a no-op (`POST /auth/logout`). The browser clears local storage and does not call that endpoint.

## Authorization and role management

`backend/src/data/access.ts` loads roles for `(org_id, user_id)`.

| Check | True when |
|-------|-----------|
| `isMember` | At least one membership row exists |
| `canOperate` | Role is `admin` or `operator` |
| `canReview` | Role is `admin` or `reviewer` |
| `hasRole(..., 'admin')` | Role is `admin` |

Reads of organization tables add an `EXISTS` membership predicate. Writes call `assertWrite` in `backend/src/data/data.service.ts`. Child rows must share `org_id` with their case or finding.

## API request lifecycle

```mermaid
flowchart TD
  req[HTTP request] --> cors[CORS origin check]
  cors --> guard{Route guard}
  guard -->|AuthGuard| jwt[Verify Bearer JWT and load user]
  guard -->|OptionalAuthGuard| optional[Attach user if token is valid]
  guard -->|No guard| handler[Controller]
  jwt --> handler
  optional --> handler
  handler --> service[Service validation and authorization]
  service --> sql[Parameterized SQL or filesystem]
  sql --> body[JSON body or file bytes]
```

Most business failures return HTTP 200 with `{ error: { message } }`. Missing or invalid Bearer tokens on guarded routes return HTTP 401. See [api/API_DOCUMENTATION.md](api/API_DOCUMENTATION.md).

## Third-party service communication

Connector collection is server-side only. The browser sends the connector key, organization id, and case id. The API checks operator rights, refuses demo cases, requires configured secrets, and performs allow-listed HTTPS GET calls. GitHub and Stripe have live pull implementations. Other registered connectors return a failed collection result when secrets exist but the handshake is not implemented.

The sign-in page can start Lovable or Google OAuth through `@lovable.dev/cloud-auth-js`. The Node API does not verify Lovable tokens. A Lovable access token is not a GuardMint JWT, so `GET /auth/user` rejects it. This is a contract gap, documented in [api/API_GAPS_AND_DEPENDENCIES.md](api/API_GAPS_AND_DEPENDENCIES.md).

## File and media management

Evidence files are stored under `UPLOAD_DIR` (default `./uploads/evidence`). The first path segment must be the organization id. Upload and delete require operator or admin. Any organization member may request a signed URL. The signed URL points at `GET /storage/evidence/file` and expires after the requested lifetime (client default 10 seconds). The HMAC uses `JWT_SECRET`.

The marketing explainer video is referenced by `frontend/src/assets/*.asset.json`. Those JSON files are asset pointers, not the media bytes. Whether the binary media is available in every checkout is not fully established by the TypeScript sources. Requires confirmation if the video fails to load.

## Notification flow

There is no email, SMS, or push notification service. The workbench bell lists recent `audit_events` rows. Settings notification toggles are kept in component state and show a session-only toast. Password reset "delivery" is a server log line.

## Payment flow

The product has no checkout, subscription, or invoice flow. Stripe appears only as a read-only evidence connector.

## Error handling

| Layer | Behaviour |
|-------|-----------|
| Frontend fetch | Non-OK HTTP becomes a thrown `Error`; query builder catches and returns `{ error }` |
| Frontend UI | Toasts via Sonner; route error UI in the root route |
| API data and auth | `{ data, error }` envelopes for many failures |
| API guards | `UnauthorizedException` → 401 |
| Signed file read | `BadRequestException` → 400 |
| Connector collect | Thrown errors become Nest 500 responses |

## Data flow between components

```mermaid
flowchart TD
  wizard[Case wizard] -->|insert organizations, cases, agents, systems| query[POST /data/query]
  upload[Evidence panel] -->|multipart file| storage[POST /storage/evidence/upload]
  upload -->|insert evidence and access_records| query
  collect[Connector panel] -->|POST /connectors/collect| apiCollect[ConnectorsService]
  apiCollect --> providers[GitHub or Stripe]
  apiCollect -->|insert evidence, access_records, audit_events| db[(PostgreSQL)]
  rules[Browser rules engine] -->|upsert findings| query
  reviewer[Reviewer actions] -->|update findings and reports| query
  query --> db
  storage --> disk[UPLOAD_DIR]
```

Rules evaluation and PDF generation run in the browser (`frontend/src/lib/rules.ts`, `frontend/src/lib/report.ts`). The API stores the resulting rows and enforces who may change status fields.
