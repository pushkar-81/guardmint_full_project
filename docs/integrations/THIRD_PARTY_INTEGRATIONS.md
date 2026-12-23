# Third-party integrations

Secret values are not recorded here. Only variable names and behaviour from source are listed.

## PostgreSQL

| Item | Detail |
|------|--------|
| Purpose | System of record |
| Method | `pg` pool in `backend/src/db/db.service.ts` |
| Auth | Connection string in `DATABASE_URL` |
| Status | Required and implemented |
| Error handling | Boot fails if migrate cannot run; query errors become API error messages |

## Local evidence filesystem

| Item | Detail |
|------|--------|
| Purpose | Store uploaded evidence bytes |
| Method | Node filesystem APIs |
| Configuration | `UPLOAD_DIR`, `PUBLIC_API_URL`, `JWT_SECRET` for signed URLs |
| Status | Implemented |
| Error handling | Path and permission failures return storage error messages |

This is local infrastructure rather than a hosted object store. No S3 or Supabase Storage client is used by the Node API.

## GitHub

| Item | Detail |
|------|--------|
| Purpose | Read-only collection of installation repositories |
| Method | HTTPS from `ConnectorsService` and `github-token.ts` |
| Auth | GitHub App JWT, then installation access token. Optional `GITHUB_INSTALLATION_TOKEN` bypass |
| Configuration names | `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_INSTALLATION_ID`, optional `GITHUB_INSTALLATION_TOKEN` |
| Request flow | Mint token, refuse non-read installation permissions, `GET https://api.github.com/installation/repositories`, map rows |
| Error handling | Failed token or HTTP call becomes a failed collection result or thrown error |
| Status | Implemented when credentials are present |
| Frontend catalogue | `frontend/src/lib/catalog.ts` still labels GitHub `planned` |

Allow-listed hosts and paths are in `backend/src/connectors/lib/registry.ts`. Collection refuses write scopes.

## Stripe

| Item | Detail |
|------|--------|
| Purpose | Read the Stripe account as audit evidence |
| Method | `GET https://api.stripe.com/v1/account` |
| Auth | Restricted key in `STRIPE_RESTRICTED_KEY`; key must start with `rk_` |
| Status | Implemented when the key is present |
| Frontend catalogue | Labelled `planned` |
| Payments | Not a GuardMint billing integration |

## AWS, Salesforce, Zendesk, HubSpot

| Item | Detail |
|------|--------|
| Purpose | Declared first-cut connectors |
| Readiness | `GET /connectors/readiness` checks secret names |
| Configuration names | `AWS_ROLE_ARN`, `AWS_EXTERNAL_ID`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET`, `ZENDESK_CLIENT_ID`, `ZENDESK_CLIENT_SECRET`, `ZENDESK_SUBDOMAIN`, `HUBSPOT_CLIENT_ID`, `HUBSPOT_CLIENT_SECRET` |
| Live collect | Not completed. The API returns a failed result stating the handshake is not completed |
| Status | Partial |

Frontend catalogue labels AWS, Salesforce, and Zendesk as `demo`, and HubSpot as `planned`. Demo connect does not call these providers.

## Lovable cloud auth

| Item | Detail |
|------|--------|
| Purpose | Google and Lovable buttons on `/auth` |
| SDK | `@lovable.dev/cloud-auth-js` `^1.3.0` |
| Code | `frontend/src/integrations/lovable/index.ts` |
| Backend support | None. GuardMint JWT verification rejects provider tokens |
| Status | UI present; end-to-end session with the Node API is not working based on the token check |
| Related build tooling | `@lovable.dev/vite-tanstack-config` |

## Lovable error reporting

`frontend/src/lib/lovable-error-reporting.ts` is used by the root error boundary. The exact remote endpoint and credentials are managed by that helper and the Lovable runtime. Production destination is not fully specified in the GuardMint API. Requires confirmation.

## Packages present but not integrated as product services

| Package or name | Observation |
|-----------------|-------------|
| `@nestjs/observe` | Backend dependency; not imported by `AppModule` |
| `@nestjs/mau` | Deploy helper dependency; no deployment config in the repository |
| Drizzle / `postgres` | Frontend dev tooling and historical migrations |
| jsPDF, Papa Parse, Recharts | Browser libraries, not remote services |

## Email, push, payments, queues

Not identified in the current repository. Requires confirmation.

## Catalogue-only providers

`frontend/src/lib/catalog.ts` lists additional providers such as Azure, Google Cloud, Okta, GitLab, Slack, and Microsoft 365 as `manual` or `planned`. Those entries describe product availability. They are not live API integrations in this build. Manual means evidence upload is the supported path.
