# API authentication

## Mechanism

GuardMint issues its own JWTs. There is no server session store and no refresh token.

| Item | Implementation |
|------|----------------|
| Algorithm | HS256 via `jsonwebtoken` |
| Secret | `JWT_SECRET`, with a development fallback in code if unset |
| Lifetime | 604800 seconds |
| Claims used | `sub` (user id), `email` |
| Password storage | bcrypt, cost 10 |
| Header | `Authorization: Bearer <access_token>` |

`AuthGuard` (`backend/src/auth/auth.guard.ts`) rejects a missing Bearer header, an invalid token, or a token whose user id is not in `users`. It then attaches the database user, including the current `full_name`.

`OptionalAuthGuard` allows the request to continue without a user. A bad token is ignored rather than rejected. `DataService` then requires a user except for public `audit_requests` inserts.

## Public routes

- `GET /`, `GET /health`
- `POST /auth/signup`, `/auth/login`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`
- `POST /data/query` only for unauthenticated `audit_requests` insert; other actions return an unauthorized error object
- `GET /storage/evidence/file` with `path`, `exp`, and `sig`

## Session payload

Successful login, signup, and reset return:

```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 604800,
  "user": {
    "id": "<uuid>",
    "email": "auditor@example.com",
    "user_metadata": { "full_name": "Alex Auditor" },
    "identities": [{ "id": "<uuid>" }]
  }
}
```

## Roles

The JWT does not contain roles. After authentication, `Access` loads `organization_members` for the user and organization involved in the request.

## Logout

`POST /auth/logout` returns `{ "error": null }` and does not invalidate the JWT. A copied token remains valid until expiry or until the user row disappears.

## Password reset

The raw token is placed on the redirect URL. Only the SHA-256 hash is stored. Tokens expire after one hour and are marked used after a successful reset. The URL is written to the server log.

## Client storage

The frontend stores the session in `localStorage` under `guardmint.session` and sends the access token on subsequent calls.

## What is not accepted

Lovable or Google OAuth access tokens are not GuardMint JWTs. `AuthService.verify` rejects them. The sign-in page still offers those providers. See [gaps](API_GAPS_AND_DEPENDENCIES.md).
