# GuardMint

GuardMint is an audit-only workbench for reviewing the access granted to AI agents and service identities. This repository holds the analysed source and the technical documentation package.

The public `guardmint_full_project` repository was empty when this package was produced. The implementation lives in two applications, copied here without changing their behaviour:

| Directory | Application | Source repository |
|-----------|-------------|-------------------|
| `frontend/` | TanStack Start web application (marketing site and signed-in workbench) | `Guardmint_Frontend` |
| `backend/` | NestJS API, PostgreSQL schema, evidence storage, and read-only connectors | `Guardmint_Backend` |
| `docs/` | Technical documentation | Written from the source in this repository |

There is no separate admin application. Organization administration is the Settings area of the signed-in workbench, gated by the `admin` role.

## Documentation

Start at [docs/README.md](docs/README.md).

## Local run

1. Start PostgreSQL and the API from `backend/` (see [docs/backend/BACKEND_SETUP_GUIDE.md](docs/backend/BACKEND_SETUP_GUIDE.md)).
2. Start the web application from `frontend/` with `VITE_API_URL` pointing at the API (see [docs/frontend/FRONTEND_SETUP_GUIDE.md](docs/frontend/FRONTEND_SETUP_GUIDE.md)).

Do not commit real credentials. Environment variable names are listed in the setup guides. Secret values are never documented.
