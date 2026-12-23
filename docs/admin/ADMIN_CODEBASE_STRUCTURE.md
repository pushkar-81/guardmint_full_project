# Admin codebase structure

No `admin/` application directory exists. The files below implement organization administration.

## Frontend

| File | Responsibility |
|------|----------------|
| `frontend/src/routes/_authenticated/app/settings.tsx` | Settings tabs: organization, team and roles, rules, retention, integrations, security, notifications |
| `frontend/src/lib/db.ts` | `useOrgs`, `useMembers`, `useProfiles`, `useRules`, `useRoles`, `isAdmin` |
| `frontend/src/components/app/AppShell.tsx` | Navigation entry to Settings |
| `frontend/src/routes/_authenticated/route.tsx` | Requires a signed-in user before Settings can load |
| `frontend/src/integrations/api/client.ts` | Sends admin table queries to `/data/query` |
| `frontend/src/integrations/api/types.ts` | `app_role` union and table row types |
| `frontend/AGENTS.md` | States that roles live in `organization_members` and UI checks are not authoritative |

## Backend

| File | Responsibility |
|------|----------------|
| `backend/src/data/access.ts` | Role lookup and `canOperate` / `canReview` |
| `backend/src/data/data.service.ts` | Organization and membership write rules; demo organization freeze |
| `backend/src/db/tables.ts` | Columns allowed on `organizations` and `organization_members` |
| `backend/sql/schema.sql` | `app_role` enum and membership uniqueness |
| `backend/sql/seed.sql` | Demo organization used as the default viewer membership |

## What is not present

- Admin layout, admin route group, or admin middleware
- Admin-only HTTP controllers
- Invitation email flow
- Cross-organization user directory for platform operators

Those items are not identified in the current repository. Requires confirmation.
