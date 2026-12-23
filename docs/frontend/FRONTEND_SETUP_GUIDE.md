# Frontend setup guide

## Prerequisites

- Node.js compatible with Vite 8 and the lockfile. The backend README requires Node.js 22+; use that version for both apps unless a local constraint says otherwise.
- npm. The repository also contains `bun.lock` and `bunfig.toml`; npm is the path documented in `frontend/README.md`.
- A running GuardMint API. See [backend setup](../backend/BACKEND_SETUP_GUIDE.md).

## Dependencies

From `frontend/`:

```bash
npm install
```

## Environment variables

Copy the example file and set the API URL:

```bash
cp .env.example .env
```

| Variable | Required | Example shape |
|----------|----------|---------------|
| `VITE_API_URL` | Yes for a non-default API | `http://127.0.0.1:3001` |

`frontend/.env.example` contains only `VITE_API_URL`. Do not put connector secrets in the frontend environment; Vite would expose `VITE_` values to the browser.

## Local execution

Start the API first, then:

```bash
npm run dev
```

The Lovable Vite config selects the dev host and port. The backend CORS example allows `http://localhost:8080` and `http://localhost:3000`. If the dev server listens on another origin, add that origin to `FRONTEND_ORIGIN` on the API.

Open the printed local URL, create an account, and confirm the workbench loads.

## Build

```bash
npm run build
npm run preview
```

## Tests and lint

```bash
npm test
npm run lint
```

## Troubleshooting

| Symptom | Check |
|---------|-------|
| Sign-in fails with a network error | API is running and `VITE_API_URL` matches it |
| Browser CORS error | API `FRONTEND_ORIGIN` includes the page origin |
| Signed-in pages redirect to `/auth` | Session missing, API down, or token rejected |
| Google or Lovable sign-in fails after redirect | Node API does not verify those tokens |
| Evidence upload fails | Caller needs operator or admin; path must start with the organization id |

More cases: [troubleshooting](../maintenance/TROUBLESHOOTING.md).
