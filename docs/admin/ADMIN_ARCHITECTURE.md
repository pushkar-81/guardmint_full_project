# Admin architecture

## What exists

GuardMint does not ship a separate admin application, admin router, or admin API prefix. Administration is part of the signed-in workbench:

- Organization profile and team roles: `frontend/src/routes/_authenticated/app/settings.tsx`
- Role helpers: `frontend/src/lib/db.ts` (`isAdmin`, `canOperate`, `canReview`)
- Enforcement: `backend/src/data/data.service.ts` and `backend/src/data/access.ts`

A platform-wide super-admin role is not identified in the current repository. Requires confirmation if one was intended outside this codebase.

## Technology stack

The admin surfaces use the same stack as the frontend: TanStack Start, React, TanStack Query, and the Node API client. See [frontend architecture](../frontend/FRONTEND_ARCHITECTURE.md).

## Routing

| Route | Admin relevance |
|-------|-----------------|
| `/app/settings` | Organization, team, rules, retention copy, integration copy, security copy, notification toggles |
| `/app/profile` | The signed-in user's own profile, not organization administration |
| `/app/integrations/$key` | Demo connect and revoke require operate; consent copy refers to an authorised administrator |

There is no `/admin` path in `frontend/src/routeTree.gen.ts`.

## Authentication

Admin users sign in through `/auth` like every other user. The API identifies them by JWT and then loads organization roles. There is no separate admin login.

## Role-based access control

| Action | API rule |
|--------|----------|
| Update organization | Caller has `admin` on that organization, and `is_demo` is false |
| Insert organization | Any signed-in user; creator becomes `admin` and `operator` |
| Manage `organization_members` | Caller has `admin`; a user cannot delete their own membership |
| Read organization data | Any membership, including `viewer` |
| Operate audit data | `admin` or `operator` |
| Review decisions | `admin` or `reviewer` |

`admin` satisfies both `canOperate` and `canReview`.

Demo organization `00000000-0000-0000-0000-0000000000d1` is read-only for organization updates.

## Dashboard and navigation

Administrators use the same `AppShell` navigation as other members. Settings is a top-level workbench item. The overview dashboard is not an admin console; it summarises audit work.

## Reusable components

Settings uses shared `Tabs`, `Select`, `Input`, `Switch`, `Button`, and case `Field` / `Confirm` helpers.

## State management

Organization list, members, profiles, and rules are React Query hooks in `frontend/src/lib/db.ts`. The selected organization is local component state.

## API communication

All admin reads and writes use `POST /data/query`. No admin-specific endpoint exists.

## Form handling and validation

Organization name is required by the API on insert. Member role values must be one of the `app_role` enum values at the database. The Settings UI offers the four roles. Client checks hide controls; the API still rejects unauthorized writes.

## Data tables and filters

The team tab lists members for the selected organization and joins profile display data from the profiles query. There is no server-side pagination API.

## CRUD operations

| Record | Create | Read | Update | Delete |
|--------|--------|------|--------|--------|
| Organization | Any signed-in user | Members | Admin, non-demo | Not exposed as a dedicated UI action in the analysed settings flow |
| Membership | Admin | Members | Not a separate update path in the settings handlers analysed; role grants are inserts | Admin, except self |
| Audit rules | Not allowed | Any member of at least one organization | Not allowed | Not allowed |

## Error handling

Failed queries surface the API `error.message` through toasts.

## File management

Administrators who also hold operate rights can upload evidence. File APIs check `canOperate`, which `admin` satisfies. There is no admin-only file browser.

## Reports and analytics

There is no admin analytics module. Report approval is a reviewer action, which `admin` can perform. The overview page shows workbench metrics, not platform metrics.

## Environment configuration

Admin features need the same `VITE_API_URL` as the rest of the frontend. No admin-specific environment variable exists.
