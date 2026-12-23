# Troubleshooting

Issues below are grounded in the current code and configuration.

## Setup

### API fails during startup

`DbService.onModuleInit` runs `sql/schema.sql` and `sql/seed.sql`. If PostgreSQL is down or `DATABASE_URL` is wrong, the process fails before serving traffic. The health route is unavailable until boot succeeds.

Confirm the database exists and the API working directory can read the `sql` folder.

### Frontend cannot reach the API

The client uses `VITE_API_URL`, then `API_URL`, then `http://127.0.0.1:3001`. A production build keeps the value that was present at build time.

### CORS errors in the browser

`backend/src/main.ts` allows origins from `FRONTEND_ORIGIN`. If that variable is set and does not include the page origin, the browser blocks the response. The example file lists localhost ports 8080 and 3000.

## Authentication

### Signed-in routes redirect to `/auth`

`frontend/src/routes/_authenticated/route.tsx` calls `GET /auth/user`. A missing session, expired JWT, wrong `JWT_SECRET`, or stopped API all produce this redirect.

### Google or Lovable sign-in fails

The OAuth helper stores the provider access token and calls `GET /auth/user`. The API verifies GuardMint JWTs only. Use email and password against the Node API.

### Password reset link never arrives

`AuthService.requestReset` writes the link to the API process log. No mail provider is configured. Read the API log in a trusted environment. The link contains a secret token; do not paste production logs into tickets.

### Duplicate signup looks successful but does not sign in

Duplicate email returns a zero UUID and no session. The auth page maps empty identities to an existing-account message.

## Data and authorization

### Query returns `Unauthorized`

`POST /data/query` needs a valid Bearer token except for public audit-request inserts. An expired token on this route is ignored by `OptionalAuthGuard`, and the service then returns the unauthorized error object.

### Query returns `Not allowed` or a role message

The caller lacks membership or the required role. Viewers can read organization data and cannot perform operate or review writes. Demo organization updates are rejected.

### Finding decision fails

Only `admin` or `reviewer` may change finding status.

### Report approval fails

Approval requires review rights, a leadership decision, and a different user from `audit_cases.operator_id` when that field is set. Approved revisions cannot be edited except to mark them superseded.

### Evidence stays `review_needed`

Uploaders who cannot review cannot leave evidence accepted. A reviewer or admin must update `processing_status`.

## Files

### Upload rejected

The path must stay under `UPLOAD_DIR`, and the first segment must be an organization where the caller can operate.

### Download link fails immediately

The UI requests a 10-second signed URL. Clock skew or a delayed click can expire it. `PUBLIC_API_URL` must be reachable by the browser.

## Connectors

### Readiness shows `credentials_missing`

The API process does not have every variable listed in `missingSecrets`. Set them on the API host, not in the frontend.

### Collect fails on the demo case

`ConnectorsService.collect` rejects `is_demo` cases. Create a non-demo case.

### Collect fails for AWS or Salesforce

Those connectors do not have a completed live handshake in this build, even if secrets are present.

### GitHub collection refused

The installation token request fails if credentials are incomplete, or if the installation granted any non-read permission.

## Database

### New column missing after a code update

Startup uses `CREATE TABLE IF NOT EXISTS`. Existing tables are not altered. A database created from an older schema will not gain new columns automatically.

### Audit request insert fails after client validation

Database CHECK constraints are stricter than the API length checks. Shorten the submitted fields to the schema limits in [database architecture](../backend/DATABASE_ARCHITECTURE.md).

## Tests

Backend e2e requires a reachable PostgreSQL database because boot runs migrate. Frontend unit tests do not start the API.
