# Frontend architecture

Related documents: [codebase structure](FRONTEND_CODEBASE_STRUCTURE.md), [features](FRONTEND_FEATURE_DOCUMENTATION.md), [setup](FRONTEND_SETUP_GUIDE.md), [admin surfaces](../admin/ADMIN_ARCHITECTURE.md).

## Technology stack

| Concern | Choice | Declared version |
|---------|--------|------------------|
| UI library | React | `^19.2.0` |
| Application framework | TanStack Start | `1.168.61` |
| Routing | TanStack Router | `1.170.42` |
| Server-state cache | TanStack Query | `^5.101.1` |
| Styling | Tailwind CSS | `^4.3.5` |
| Primitives | Radix UI and local `src/components/ui` | See `frontend/package.json` |
| Forms | react-hook-form and Zod | `^7.71.2`, `^4.6.7` |
| Bundler | Vite | `8.1.7` |
| Language | TypeScript | `^5.8.3` |

The package name in `frontend/package.json` is `tanstack_start_ts`.

## Application architecture

The app is a TanStack Start project. `frontend/vite.config.ts` uses `@lovable.dev/vite-tanstack-config` and sets the server entry to `src/server.ts`. `src/server.ts` wraps the Start server entry and turns catastrophic SSR failures into an HTML error page. `src/start.ts` registers CSRF middleware for server functions, error middleware, and `attachApiAuth`.

No `createServerFn` definitions were found under `frontend/src`. Business calls run in the browser against the Node API.

## Folder and file structure

See [FRONTEND_CODEBASE_STRUCTURE.md](FRONTEND_CODEBASE_STRUCTURE.md).

## Entry points

| File | Role |
|------|------|
| `frontend/src/router.tsx` | Creates the router and a QueryClient |
| `frontend/src/routes/__root.tsx` | HTML shell, query provider, auth listener |
| `frontend/src/routeTree.gen.ts` | Generated route tree; do not edit |
| `frontend/src/server.ts` | SSR fetch handler |
| `frontend/src/start.ts` | Start instance and middleware |

## Routing and navigation

Public routes: `/`, `/auth`, `/forgot-password`, `/reset-password`, `/request-audit`, `/privacy`, `/terms`, `/presentation-print`.

Authenticated layout: `/_authenticated` sets `ssr: false` and redirects to `/auth` when `api.auth.getUser()` returns no user.

Signed-in routes: `/app`, `/app/cases`, `/app/cases/new`, `/app/cases/$caseId`, `/app/agents`, `/app/evidence`, `/app/access`, `/app/findings`, `/app/reports`, `/app/history`, `/app/integrations`, `/app/integrations/$key`, `/app/settings`, `/app/profile`, `/app/presentation`.

Global case pages accept `?case=`. The case workspace accepts `?tab=`. The case list accepts `?q=`.

`AppShell` provides the signed-in navigation, case search, and the audit-event bell.

## State management

TanStack Query holds server state. Shared hooks live in `frontend/src/lib/db.ts` (`useCases`, `useCase`, `useRules`, `useConnections`, `useRoles`, and related hooks). Mutations call `useInvalidate()`.

Local UI state covers wizards, dialogs, and filters. There is no Redux or Zustand store.

## API integration architecture

`frontend/src/integrations/api/client.ts` exports `api`:

- `api.auth.*` for account endpoints
- `api.from(table)` for `/data/query`
- `api.storage.from("evidence")` for file endpoints

Connector calls are separate functions in `frontend/src/lib/connectors.functions.ts`.

## Authentication handling

Email and password sign-in and sign-up call the Node API. On success the session is stored and listeners emit `SIGNED_IN`. The authenticated layout re-checks the user through `GET /auth/user`.

The sign-in page also offers Google and Lovable buttons via `frontend/src/integrations/lovable/index.ts`. Those tokens are passed to `api.auth.setSession`, which then calls `GET /auth/user`. The Node API accepts only JWTs it signed. See [API gaps](../api/API_GAPS_AND_DEPENDENCIES.md).

## Token management

| Item | Storage | Lifetime |
|------|---------|----------|
| Session JSON | `localStorage` `guardmint.session` | JWT `expires_in` is 604800 seconds |
| Password reset token | URL `?token=`, then `sessionStorage` `guardmint.recovery` | Server token lasts 1 hour |

There is no refresh token. When `GET /auth/user` fails, the client clears the session.

## Local storage and caching

- `guardmint.session` — auth session
- `gm-input-suggestions` — optional input suggestions in `frontend/src/components/ui/input.tsx`
- React Query cache — invalidated after mutations; rules and report drafts refetch case data before computing
- `useSession` uses `staleTime` of 60 seconds

## UI component structure

- `components/landing` — public marketing and auth card
- `components/app` — shell, status badges, workflow guide, connector collect panel
- `components/case` — case panels reused by the case workspace and global pages
- `components/ui` — shared primitives
- `components/brand` — logo

## Reusable components

Case panels (`OverviewPanel`, `AgentsPanel`, `SystemsPanel`, `EvidencePanel`, `AccessPanel`, `ApprovalsPanel`, `FindingsPanel`, `ReportsPanel`, `RemediationPanel`, `HistoryPanel`) are mounted both from `/app/cases/$caseId` and from global routes through `GlobalCasePage`.

## Form validation

Auth forms use Zod in the route modules (email format, password length 8 to 72). The request-audit form validates in the route before insert. The API applies its own checks and database constraints. Client validation is not the authorization boundary.

## Error and exception handling

Query helpers in `src/lib/db.ts` throw when the API returns `error`. Screens catch and show `toast.error`. The root route reports errors through `src/lib/lovable-error-reporting.ts`. SSR failures are normalized in `src/server.ts`.

## Loading states

React Query `isLoading` / pending flags drive skeletons and disabled buttons. The authenticated layout does not server-render the workbench (`ssr: false`).

## File and image uploads

`EvidencePanel` accepts structured and document files. Structured files are parsed with Papa Parse or JSON, previewed through `processRows` in `frontend/src/lib/importer.ts`, then uploaded to `POST /storage/evidence/upload`. The storage path is `{org_id}/{case_id}/{uuid}-{sanitizedName}`. After upload the panel inserts an `evidence` row and optional `access_records`.

Download uses a signed URL. Delete removes the object and the evidence row.

## Push notifications

Not implemented. The bell is an in-app list of `audit_events`.

## Third-party packages

Notable runtime packages: Radix UI, Lucide, Sonner, jsPDF, Papa Parse, Recharts, date-fns, Zod, Lovable cloud auth. Dev packages include Vitest, ESLint, and Drizzle Kit. Drizzle is not used on the runtime request path.

## Environment configuration

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | API base URL baked into the browser bundle |
| `API_URL` | Server-side fallback read by the API client |
| `LOVABLE_DB_MIGRATION_URL` | Drizzle Kit only (`frontend/drizzle.config.ts`) |

Connector secrets are not frontend variables. They belong on the API host.

## Build and release process

```bash
npm run build
npm run preview
```

`vite build` produces the Start/Nitro output. The Lovable Vite config comments say the default Nitro target is Cloudflare. Production hosting for this repository is not identified beyond that build default. Requires confirmation. See [deployment architecture](../deployment/DEPLOYMENT_ARCHITECTURE.md).
