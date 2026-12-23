# Admin setup guide

Admin features are not a separate install. Run the frontend and backend, then use an organization admin account.

## Prerequisites

- Backend running with schema and seed applied. See [backend setup](../backend/BACKEND_SETUP_GUIDE.md).
- Frontend running against that API. See [frontend setup](../frontend/FRONTEND_SETUP_GUIDE.md).

## Create an administrator

1. Open `/auth` and create an account. The API adds the user to the demo organization as `viewer`.
2. Open `/app/cases/new` and create a new organization as part of the case wizard.
3. The API inserts `admin` and `operator` memberships for the creator.
4. Open `/app/settings`, select the new organization, and confirm Organization and Team & roles can be edited.

The demo organization remains read-only.

## Environment variables

No admin-specific variables. The frontend needs `VITE_API_URL`. The API needs `DATABASE_URL`, `JWT_SECRET`, and `FRONTEND_ORIGIN`.

## Local execution

Use the same dev servers as the rest of the product. There is no admin build target.

## Build

`npm run build` in `frontend/` builds the whole web application, including Settings.

## Checks after setup

| Check | Expected result |
|-------|-----------------|
| Viewer on the demo organization opens Settings | Organization edits are rejected by the API if attempted |
| Creator of a new organization opens Settings | Organization update succeeds |
| Admin adds another role row | Membership appears after refresh |
| Admin tries to delete their own membership | API returns an error message |
