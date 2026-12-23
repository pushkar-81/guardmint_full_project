# Admin feature documentation

## Organization profile

- **Purpose:** Maintain the customer organization name, industry, and primary contact.
- **Screen:** Settings → Organization.
- **Operations:** Read organizations the user belongs to; update the selected non-demo organization.
- **Permissions:** API requires `admin` and rejects demo organizations.
- **API:** `POST /data/query` select/update on `organizations`.
- **Workflow:** Choose an organization in the Settings selector, edit fields, save. Failure shows the API message.

## Team and roles

- **Purpose:** Grant or remove organization roles.
- **Screen:** Settings → Team & roles.
- **Operations:** List members, insert a membership row, delete a membership row.
- **Permissions:** API requires `admin`. Self-removal is rejected.
- **API:** `organization_members` select, insert, delete; `profiles` select for display names.
- **Workflow:** An admin adds a user id with a role, or removes a membership. The UI copy describes admin, operator, reviewer, and viewer.
- **Edge cases:** Membership is unique on `(org_id, user_id, role)`, so one user may hold more than one role. `organization_members.user_id` has no foreign key to `users`. The settings flow analysed here grants roles by user id; a full invitation-by-email workflow is not identified. Requires confirmation of the intended invite UX.

## Audit rules catalogue

- **Purpose:** Show the rule definitions the workbench uses.
- **Screen:** Settings → Audit rules.
- **Operations:** Read only.
- **Permissions:** Any user who belongs to at least one organization.
- **API:** `audit_rules` select. Inserts, updates, and deletes are rejected.
- **Workflow:** Rules are seeded by `backend/sql/seed.sql` as GM-01 through GM-09. The browser rules engine in `frontend/src/lib/rules.ts` is the executable logic; the table is the catalogue displayed to users.

## Retention, integrations, and security tabs

- **Purpose:** Explain evidence retention, connector posture, and security expectations.
- **Operations:** Informational UI. No dedicated settings API.
- **Permissions:** Visible to signed-in members. Changing retention dates on a case is an operate action on the case, not a Settings write.

## Notification preferences

- **Purpose:** Present notification toggles.
- **Current implementation:** Component state and a toast that the choice is saved for this session.
- **API:** None.
- **Impact:** Preferences are lost on reload. See [known issues](../maintenance/KNOWN_ISSUES.md).

## Demo organization constraints

New users receive `viewer` on the seeded demo organization. They can inspect demo data. They cannot update that organization. Real administration starts when the user creates an organization and becomes its admin.

## Reviewer and operator administration overlap

An organization admin can also operate and review. Report approval still refuses the case operator when `audit_cases.operator_id` equals the approving user, even if that user is an admin. That check is in `guardReport` in `backend/src/data/data.service.ts`.
