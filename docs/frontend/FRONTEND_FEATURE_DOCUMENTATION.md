# Frontend feature documentation

Each feature below is implemented in `frontend/`. API contracts are in [API endpoints](../api/API_ENDPOINTS.md). Role enforcement is described in [admin architecture](../admin/ADMIN_ARCHITECTURE.md) and [backend features](../backend/BACKEND_FEATURE_DOCUMENTATION.md).

## Public landing

- **Purpose:** Explain the audit product and route visitors to sign-in, the workbench, or the audit request form.
- **Screen:** `/` (`frontend/src/routes/index.tsx`).
- **Logic:** Connector availability comes from `frontend/src/lib/catalog.ts`.
- **API:** None for the page itself.
- **Edge cases:** The overview later links to the seeded demo case id `00000000-0000-0000-0000-0000000000c1`.

## Sign in and sign up

- **Purpose:** Create a GuardMint account or start a session.
- **Screen:** `/auth`.
- **Flow:** Zod-validated email and password. Sign-up sends `full_name`. Success stores the session and navigates to `/app`.
- **API:** `POST /auth/signup`, `POST /auth/login`, `GET /auth/user`.
- **Validation:** Email format; password 8 to 72 characters on the client; API requires password length at least 8.
- **Edge cases:** Duplicate email returns a success-shaped payload with a zero UUID and no session. The page treats missing identities as an existing account. Google and Lovable buttons are rendered; the Node API does not accept those tokens.

## Password reset

- **Screens:** `/forgot-password`, `/reset-password`.
- **API:** `POST /auth/forgot-password`, then `POST /auth/reset-password` through `api.auth.updateUser` while the recovery token is present.
- **Edge cases:** The API always returns success for forgot-password. The reset link is logged by the API, not emailed. The reset page treats the recovery token as a temporary session marker in `sessionStorage`.

## Audit request

- **Purpose:** Capture a public lead.
- **Screen:** `/request-audit`.
- **API:** Unauthenticated `POST /data/query` insert into `audit_requests`.
- **Validation:** Client form checks plus API length and email checks. Database CHECK constraints are stricter than the API checks. See gaps.

## Legal pages

- **Screens:** `/privacy`, `/terms`.
- **Status:** Draft copy in the route modules. No API.

## Product presentation

- **Screens:** `/app/presentation` (signed in) and `/presentation-print` (public).
- **Logic:** Slide content in `frontend/src/lib/presentation.ts`. The print route is intended to avoid customer audit data.
- **API:** None for slide content.

## Workbench overview

- **Screen:** `/app`.
- **Logic:** Aggregates cases, findings, and evidence through React Query hooks.
- **API:** `/data/query` selects.
- **Edge cases:** Includes a link to the seeded demo case.

## Case list and case workspace

- **Screens:** `/app/cases`, `/app/cases/$caseId`.
- **Flow:** List and search cases. Open a case and switch tabs: overview, agents, systems, evidence, access, approvals, findings, reports, remediation, history.
- **API:** Selects and updates on `audit_cases` and child tables.
- **Roles:** Scope edits require operate rights and case status `draft` or `scoped` in the UI.

## Case creation wizard

- **Screen:** `/app/cases/new`.
- **Flow:** Organization, agents, systems, scope, evidence method, review.
- **API:** Insert `organizations` (optional), `audit_cases`, `agents`, `systems`; log `audit_events`.
- **Business logic:** Creating an organization causes the API to grant the creator `admin` and `operator`.
- **Edge cases:** Wizard copy states that real providers are not configured and demo connections are used. Existing-organization creation requires operate rights in the UI.

## Agents and systems

- **Screens:** Case tabs and `/app/agents`.
- **API:** CRUD on `agents`; insert and delete on `systems`.
- **Roles:** Operate.

## Evidence

- **Screens:** Case tab and `/app/evidence`.
- **Flow:** Choose a file, preview structured rows, upload, insert evidence, optionally insert access records. Reviewers accept or reject `processing_status`. Operators can delete.
- **API:** Storage upload, signed URL, remove; `/data/query` on `evidence` and `access_records`.
- **Validation:** Importer allow-list, secret-like value rejection, duplicate hash check in the UI. API requires `storage_path` to start with the organization id.
- **Edge cases:** Access records cannot be updated after import. Operators cannot set `processing_status` to accepted; the API forces `review_needed` when the uploader cannot review.

## Access map and approvals

- **Screens:** Case tabs and `/app/access`.
- **Logic:** Access panel is a read and filter view of `access_records`. Approvals panel inserts and updates `approval_controls`.
- **Roles:** Approval writes require operate.

## Findings and rules

- **Screens:** Case tab and `/app/findings`.
- **Flow:** Refetch case data, run `runRules` in the browser, upsert findings on `(case_id, fingerprint)` with `ignoreDuplicates`. Reviewers change status. Comments and owner/due date updates follow.
- **API:** `audit_rules` select; `findings` upsert/update; `reviews` insert; `finding_comments` insert; `remediation_items` insert.
- **Business logic:** Rules propose; they do not confirm. Status changes are reviewer-only on the API.
- **Edge cases:** `ignoreDuplicates` keeps an existing finding, including a prior reviewer decision, when the same fingerprint is proposed again.

## Reports

- **Screen:** Case tab and `/app/reports`.
- **Flow:** Build a snapshot in the browser, insert a draft `report_revisions` row, optional second review field, reviewer approval with a leadership decision, then supersede the previous approved revision. PDF and CSV are generated in the browser.
- **API:** `report_revisions` insert/update; `reviews` insert; `audit_events` insert with `report.exported`.
- **Edge cases:** The case operator cannot approve their own report. Approved revisions are frozen except for supersede. Export event insert is rejected unless the revision is approved. `second_reviewed_by` exists on the Node schema.

## Remediation tracking

- **Screen:** Findings area and remediation panel.
- **Logic:** Track customer corrective action. Closing as `verified_closed` requires a reviewer and non-empty `recheck_evidence`.
- **API:** `remediation_items` update.
- **Product rule:** GuardMint records remediation; it does not apply the fix in the customer system.

## History

- **Screen:** `/app/history` and the case history tab.
- **API:** Select `audit_events`. Inserts happen through `logEvent` after user actions.

## Integrations

- **Screens:** `/app/integrations`, `/app/integrations/$key`.
- **Logic:** Catalogue availability is `demo`, `manual`, or `planned`. Demo connect upserts a `connections` row with `is_demo: true` after a simulated delay. If the key exists in the connector registry, `ConnectorCollectPanel` can call live collect.
- **API:** `connections` upsert/update; `GET /connectors/readiness`; `POST /connectors/collect`.
- **Edge cases:** Catalogue labels and live API capability disagree for GitHub and Stripe (catalogue says planned; API can collect). Collect refuses demo cases. Consent checkbox is a UI gate.

## Settings

See [admin feature documentation](../admin/ADMIN_FEATURE_DOCUMENTATION.md).

## Profile

- **Screen:** `/app/profile`.
- **API:** Update own `profiles` row; `PATCH /auth/user` for password change.
- **Validation:** Name and title trimmed to 100 characters in the UI. Password rules enforced by the API.

## Global case pages

`/app/agents`, `/app/evidence`, `/app/access`, `/app/findings`, and `/app/reports` reuse case panels. `CasePicker` reads `?case=` and falls back to the demo case id when none is selected.
