# Backend feature documentation

## Health

`GET /` and `GET /health` return `{ ok: true, service: "guardmint" }`. They do not check the database.

## Account lifecycle

Signup normalizes email, requires a password of at least 8 characters, stores a bcrypt hash, creates a profile, and adds `viewer` on the demo organization. A duplicate email returns HTTP 200 with a zero UUID, `session: null`, and `error: null`.

Login returns a session or `{ error: { message: "Invalid login credentials" } }`.

Password change requires the new password, optionally verifies the current password, and rejects reuse of the current password.

Forgot-password never reveals whether the email exists. Reset consumes a one-hour token and returns a new session.

## Organization-scoped data API

`POST /data/query` is the business API. Supported actions: `select`, `insert`, `update`, `delete`, `upsert`.

Public exception: unauthenticated insert into `audit_requests`.

Read rules:

- `audit_requests` cannot be selected through this API.
- `audit_rules` can be read by a member of any organization.
- `profiles` can be read for the caller and for people who share an organization.
- Other exposed tables are limited to organizations the caller belongs to.

Write rules of note:

- New organizations force `created_by` to the caller and `is_demo` to false, then grant `admin` and `operator`.
- Profiles cannot be inserted through the data API.
- Audit rules and audit requests are read-only after the public insert path.
- Access records cannot be updated.
- Report revisions cannot be deleted.
- New report revisions are forced to `draft`.
- Finding status changes require review rights and stamp `decided_by` and `decided_at`.
- Evidence `processing_status` changes require review rights.
- Evidence inserted by a non-reviewer cannot stay `accepted`.
- Audit events can be inserted by members and cannot be updated or deleted. `actor_id` is forced to the caller.
- `report.exported` events require an approved revision id in metadata.
- Approving a report moves the case to `approved` when the case is still in an earlier status.
- The case operator cannot approve that case's report.
- Closing remediation as `verified_closed` requires review rights and recheck evidence.
- Child rows must match the parent case or finding organization.

## Evidence storage

Upload and remove require operate rights on the organization id in the first path segment. Signed URL requires membership. Download requires a valid unexpired HMAC and does not require a Bearer token.

## Connector collection

Readiness reports whether each registered connector's environment variables are present. It does not call the provider.

Collect requires operate rights, a non-demo case in the same organization, and configured secrets. GitHub lists installation repositories. Stripe reads the account for a key that starts with `rk_`. Other connectors fail with a handshake-not-completed message when secrets are present. Successful rows become an evidence record, access records, and an `evidence.collected` event. `connections.last_collected_at` is not updated.

## Seeded demo

Startup seed creates ExampleCloud SaaS, nine rules, and a demo case with agents, systems, connections, evidence, access records, approval controls, and audit events. Seed data is synthetic.

## Unimplemented backend features

- Email delivery
- Server-side session revocation
- Live AWS, Salesforce, Zendesk, and HubSpot collection
- Users REST scaffold
- Background retention jobs
