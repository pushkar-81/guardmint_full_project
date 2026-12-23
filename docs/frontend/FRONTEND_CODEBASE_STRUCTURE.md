# Frontend codebase structure

Root: `frontend/`.

## Top level

| Path | Responsibility |
|------|----------------|
| `package.json` | Scripts and dependencies |
| `vite.config.ts` | Lovable TanStack Start Vite config |
| `vitest.config.ts` | Unit tests |
| `tsconfig.json` | TypeScript project |
| `components.json` | shadcn-style UI config |
| `.env.example` | `VITE_API_URL` |
| `AGENTS.md` | Product and authorization rules for contributors |
| `roadmap.md` | Delivery checklist |
| `drizzle/` | Historical SQL migrations and a stub `schema.ts` |
| `drizzle.config.ts` | Drizzle Kit config; not used by the running UI |
| `public/` | Favicon and robots.txt |
| `src/` | Application source |

## `src/`

| Path | Responsibility |
|------|----------------|
| `src/server.ts` | SSR entry wrapper |
| `src/start.ts` | Start middleware registration |
| `src/router.tsx` | Router factory |
| `src/routeTree.gen.ts` | Generated routes |
| `src/styles.css` | Global styles |
| `src/routes/` | File routes |
| `src/components/` | UI |
| `src/lib/` | Domain helpers, rules, importer, catalog |
| `src/integrations/api/` | Node API client and generated-style types |
| `src/integrations/lovable/` | Lovable OAuth helper |
| `src/hooks/use-mobile.tsx` | Viewport helper |
| `src/test/` | Vitest suites |
| `src/assets/` | Explainer media asset pointers |

## Routes

| File | Path |
|------|------|
| `src/routes/index.tsx` | `/` |
| `src/routes/auth.tsx` | `/auth` |
| `src/routes/forgot-password.tsx` | `/forgot-password` |
| `src/routes/reset-password.tsx` | `/reset-password` |
| `src/routes/request-audit.tsx` | `/request-audit` |
| `src/routes/privacy.tsx` | `/privacy` |
| `src/routes/terms.tsx` | `/terms` |
| `src/routes/presentation-print.tsx` | `/presentation-print` |
| `src/routes/_authenticated/route.tsx` | Auth gate and app shell |
| `src/routes/_authenticated/app/index.tsx` | `/app` |
| `src/routes/_authenticated/app/cases.index.tsx` | `/app/cases` |
| `src/routes/_authenticated/app/cases.new.tsx` | `/app/cases/new` |
| `src/routes/_authenticated/app/cases.$caseId.tsx` | `/app/cases/$caseId` |
| `src/routes/_authenticated/app/agents.tsx` | `/app/agents` |
| `src/routes/_authenticated/app/evidence.tsx` | `/app/evidence` |
| `src/routes/_authenticated/app/access.tsx` | `/app/access` |
| `src/routes/_authenticated/app/findings.tsx` | `/app/findings` |
| `src/routes/_authenticated/app/reports.tsx` | `/app/reports` |
| `src/routes/_authenticated/app/history.tsx` | `/app/history` |
| `src/routes/_authenticated/app/integrations.index.tsx` | `/app/integrations` |
| `src/routes/_authenticated/app/integrations.$key.tsx` | `/app/integrations/$key` |
| `src/routes/_authenticated/app/settings.tsx` | `/app/settings` |
| `src/routes/_authenticated/app/profile.tsx` | `/app/profile` |
| `src/routes/_authenticated/app/presentation.tsx` | `/app/presentation` |

## Domain libraries

| File | Responsibility |
|------|----------------|
| `src/lib/db.ts` | Query hooks, role helpers, `logEvent`, demo ids |
| `src/lib/rules.ts` | Pure rules engine GM-01 to GM-09 |
| `src/lib/importer.ts` | Evidence row validation and secret rejection |
| `src/lib/catalog.ts` | Marketing connector catalogue and availability labels |
| `src/lib/connectors/registry.ts` | First-cut connector descriptors shared with the collect UI |
| `src/lib/connectors.functions.ts` | Readiness and collect HTTP calls |
| `src/lib/report.ts` | Report snapshot, PDF, and CSV |
| `src/lib/guidance.ts` | Onboarding copy registry |
| `src/lib/presentation.ts` | Product deck content |
| `src/lib/field-examples.ts` | Field help text |
| `src/integrations/api/client.ts` | HTTP client |
| `src/integrations/api/types.ts` | Table and enum types, including legacy Supabase function names |

## Files that are present but not on the live request path

| Path | Observation |
|------|-------------|
| `src/lib/connectors/credentials.server.ts` | No route imports found |
| `src/lib/connectors/github.server.ts` | No route imports found |
| `src/lib/connectors/collect.ts` | Exercised by `src/test/connectors.test.ts`; live collect is the Node API |
| `drizzle/migrations/*.sql` | Historical Supabase-era migrations; API uses `backend/sql/schema.sql` |
| `drizzle/schema.ts` | Generated stub |

## Tests

| File | Coverage |
|------|----------|
| `src/test/rules.test.ts` | Rules engine |
| `src/test/importer.test.ts` | Importer |
| `src/test/connectors.test.ts` | Client-side read-only collector |
| `src/test/app-routing.test.tsx` | Selected route matching |
