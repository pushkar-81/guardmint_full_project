# API request and response examples

Examples follow the controller and service shapes. Tokens and password hashes are placeholders. Identifiers that appear in seed data are the synthetic demo ids.

## Health

```http
GET /health HTTP/1.1
Host: 127.0.0.1:3001
```

```json
{ "ok": true, "service": "guardmint" }
```

## Sign up

```http
POST /auth/signup HTTP/1.1
Content-Type: application/json

{
  "email": "auditor@example.com",
  "password": "correct-horse",
  "full_name": "Alex Auditor"
}
```

```json
{
  "user": {
    "id": "11111111-1111-4111-8111-111111111111",
    "email": "auditor@example.com",
    "user_metadata": { "full_name": "Alex Auditor" },
    "identities": [{ "id": "11111111-1111-4111-8111-111111111111" }]
  },
  "session": {
    "access_token": "<jwt>",
    "token_type": "bearer",
    "expires_in": 604800,
    "user": {
      "id": "11111111-1111-4111-8111-111111111111",
      "email": "auditor@example.com",
      "user_metadata": { "full_name": "Alex Auditor" },
      "identities": [{ "id": "11111111-1111-4111-8111-111111111111" }]
    }
  },
  "error": null
}
```

Duplicate email, as implemented:

```json
{
  "user": {
    "id": "00000000-0000-0000-0000-000000000000",
    "email": "auditor@example.com",
    "user_metadata": { "full_name": null },
    "identities": []
  },
  "session": null,
  "error": null
}
```

## Login failure

```json
{
  "session": null,
  "error": { "message": "Invalid login credentials" }
}
```

## Current user

```http
GET /auth/user HTTP/1.1
Authorization: Bearer <jwt>
```

```json
{
  "data": {
    "user": {
      "id": "11111111-1111-4111-8111-111111111111",
      "email": "auditor@example.com",
      "user_metadata": { "full_name": "Alex Auditor" },
      "identities": [{ "id": "11111111-1111-4111-8111-111111111111" }]
    }
  },
  "error": null
}
```

## Select cases

```http
POST /data/query HTTP/1.1
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "table": "audit_cases",
  "action": "select",
  "columns": "*",
  "filters": [],
  "orders": [{ "column": "created_at", "ascending": false }],
  "returning": true,
  "single": null
}
```

```json
{
  "data": [
    {
      "id": "00000000-0000-0000-0000-0000000000c1",
      "org_id": "00000000-0000-0000-0000-0000000000d1",
      "title": "Support Assistant access review",
      "status": "collecting",
      "is_demo": true
    }
  ],
  "error": null
}
```

The real row contains every `audit_cases` column. The example is shortened.

## Public audit request

```http
POST /data/query HTTP/1.1
Content-Type: application/json

{
  "table": "audit_requests",
  "action": "insert",
  "values": {
    "name": "Alex Auditor",
    "email": "auditor@example.com",
    "company": "ExampleCloud",
    "role": "Head of Security",
    "agent_count": "3",
    "message": "We need an access review for our support agent."
  },
  "returning": false
}
```

```json
{ "data": null, "error": null }
```

## Unauthorized data query

```json
{ "data": null, "error": { "message": "Unauthorized" } }
```

## Evidence signed URL

```http
POST /storage/evidence/signed-url HTTP/1.1
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "path": "00000000-0000-0000-0000-0000000000d1/00000000-0000-0000-0000-0000000000c1/export.csv",
  "expiresIn": 10
}
```

```json
{
  "data": {
    "signedUrl": "http://127.0.0.1:3001/storage/evidence/file?path=...&exp=1790000000&sig=<hmac>"
  },
  "error": null
}
```

## Connector readiness

```http
GET /connectors/readiness HTTP/1.1
Authorization: Bearer <jwt>
```

```json
[
  {
    "key": "github",
    "name": "GitHub",
    "status": "credentials_missing",
    "missingSecrets": ["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "GITHUB_INSTALLATION_ID"],
    "authType": "github_app",
    "readScopes": ["metadata:read", "members:read", "administration:read"]
  }
]
```

The live response includes one object per registered connector. Secret values are never returned.

## Connector collect without secrets

```http
POST /connectors/collect HTTP/1.1
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "connectorKey": "github",
  "orgId": "22222222-2222-4222-8222-222222222222",
  "caseId": "33333333-3333-4333-8333-333333333333",
  "environment": "production"
}
```

When secrets are missing, the service returns a failed collection result with `evidenceId: null` and a gap message naming the missing environment variables.
