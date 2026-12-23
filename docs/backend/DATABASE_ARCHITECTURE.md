# Database architecture

## Technology

PostgreSQL. The API applies `backend/sql/schema.sql` on startup. The backend README specifies PostgreSQL 16+. Extension `pgcrypto` provides `gen_random_uuid()`.

Historical migrations in `frontend/drizzle/migrations/` describe the earlier Supabase schema, including RLS helpers and triggers. The running Node API does not apply those files. Authorization described there is reimplemented in `backend/src/data/data.service.ts`. No database triggers are defined in `backend/sql/schema.sql`.

## Enums

| Enum | Values |
|------|--------|
| `app_role` | `admin`, `operator`, `reviewer`, `viewer` |
| `case_status` | `draft`, `scoped`, `collecting`, `reviewing`, `approved`, `delivered`, `closed` |
| `verification_status` | `verified`, `reported`, `unknown`, `na` |
| `severity` | `critical`, `high`, `medium`, `low` |
| `finding_status` | `proposed`, `confirmed`, `rejected`, `more_evidence`, `unknown` |
| `remediation_status` | `open`, `customer_working`, `evidence_submitted`, `recheck_required`, `verified_closed` |

## Tables

Auth-only tables are not exposed through `/data/query`.

### `users`

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | uuid | PK, default `gen_random_uuid()` |
| `email` | text | UNIQUE NOT NULL |
| `password_hash` | text | NOT NULL |
| `full_name` | text | |
| `created_at` | timestamptz | NOT NULL default now() |

### `password_reset_tokens`

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | uuid | PK |
| `user_id` | uuid | NOT NULL, FK `users(id)` ON DELETE CASCADE |
| `token_hash` | text | UNIQUE NOT NULL |
| `expires_at` | timestamptz | NOT NULL |
| `used_at` | timestamptz | |
| `created_at` | timestamptz | NOT NULL default now() |

### `organizations`

`id` uuid PK; `name` text NOT NULL CHECK length 1–200; `industry` text; `primary_contact` text; `is_demo` boolean NOT NULL default false; `created_by` uuid (no FK); `created_at` timestamptz.

### `profiles`

`id` uuid PK FK `users(id)` ON DELETE CASCADE; `full_name`; `email`; `title`; `created_at`.

### `organization_members`

`id` uuid PK; `org_id` uuid NOT NULL FK `organizations` ON DELETE CASCADE; `user_id` uuid NOT NULL (no FK); `role` `app_role` NOT NULL; `created_at`. UNIQUE `(org_id, user_id, role)`. Index `organization_members_user_id_idx`.

### `audit_cases`

`id` uuid PK; `org_id` FK organizations ON DELETE CASCADE; `title` CHECK length 1–200; `status` `case_status` default `draft`; `audit_owner`; `operator_id`; `reviewer_id`; `environments` text[] default `{}`; `period_start` date; `period_end` date; `excluded_systems`; `excluded_operations`; `approval_requirements`; `collection_method` default `manual`; `retention_until` date; `scope_approved_at`; `scope_approved_by`; `is_demo` default false; `created_by`; `created_at`; `updated_at`. Index on `org_id`.

### `agents`

`id` PK; `org_id` FK; `case_id` FK `audit_cases` ON DELETE CASCADE, nullable; identity and purpose fields; text arrays `connected_tools`, `intended_actions`, `sensitive_actions`; `audit_status` default `in_scope`; `created_at`. Indexes on `org_id` and `case_id`.

### `systems`

`id` PK; `org_id` FK; `case_id` NOT NULL FK; `connector_key`; `name` NOT NULL; `category`; `resources_included`; `created_at`. Indexes on `org_id` and `case_id`.

### `connections`

`id` PK; `org_id` FK; `connector_key` NOT NULL; `status` default `not_connected`; `is_demo` default true; `scopes` text[]; `last_collected_at`; `authorized_by`; `created_at`. UNIQUE `(org_id, connector_key)`.

### `evidence`

`id` PK; `org_id` FK; `case_id` FK; `title`; `source_system`; `collection_method`; `evidence_type`; `collected_at`; window dates; `file_name`; `file_hash`; `storage_path`; `redaction_status` default `not_required`; `processing_status` default `accepted`; `record_count` default 0; `authority` default `authoritative`; `is_synthetic` default false; `uploaded_by`; `created_at`. Indexes on `org_id` and `case_id`.

### `access_records`

`id` PK; `org_id` FK; `case_id` FK; `agent_id` FK `agents` ON DELETE SET NULL; `evidence_id` FK `evidence` ON DELETE SET NULL; `identity`; `system_name`; `account_role`; `resource`; `action`; `environment` default `staging`; purpose and permission fields; booleans `declared`, `configured`, `approval_required`, `is_sensitive`, `conflict`; `effective_status` default `unknown`; `observed_activity`; `grant_path`; `import_status` default `accepted`; `created_at`. Indexes on org, case, agent, and evidence.

### `approval_controls`

`id` PK; `org_id` FK; `case_id` FK; optional `access_record_id` and `evidence_id`; `action` NOT NULL; requester and approver; boolean assessment fields; `result` default `unknown`; `notes`; `created_at`. Indexes on org and case.

### `audit_rules`

`id` PK; `code`; `version` default 1; `title`; `description`; `severity`; `enabled` default true; `created_at`. UNIQUE `(code, version)`.

### `findings`

`id` PK; `org_id` FK; `case_id` FK; optional `agent_id`; rule code and version; title and narrative fields; `severity`; `confidence` default `medium`; `evidence_status`; `evidence_ids` uuid[] default `{}`; `status` default `proposed`; `decided_by`; `decided_at`; `fingerprint` NOT NULL; `created_at`. UNIQUE `(case_id, fingerprint)`. Indexes on org and case.

### `finding_comments`

`id` PK; `org_id` FK; `finding_id` FK ON DELETE CASCADE; `author_id` uuid NOT NULL (no FK); `body` CHECK length 1–4000; `created_at`. Index on `finding_id`.

### `report_revisions`

`id` PK; `org_id` FK; `case_id` FK; `revision` integer NOT NULL; `status` text default `draft`; `leadership_decision`; `decision_rationale`; `snapshot` jsonb default `{}`; `approved_by`; `approved_at`; `created_by`; `second_reviewed_by`; `created_at`. UNIQUE `(case_id, revision)`. Index on `case_id`.

### `reviews`

`id` PK; `org_id` FK; `case_id` FK; optional `finding_id` and `report_revision_id`; `reviewer_id` NOT NULL; `decision` NOT NULL; `comment`; `created_at`. Index on `case_id`.

### `remediation_items`

`id` PK; `org_id` FK; `case_id` FK; `finding_id` FK; owner and action fields; `status` default `open`; recheck fields; `created_at`. Index on `case_id`.

### `audit_events`

`id` PK; `org_id` FK; optional `case_id`; `actor_id`; `event_type`; `summary`; `metadata` jsonb default `{}`; `created_at`. Indexes on org, case, and `created_at DESC`.

### `audit_requests`

`id` PK; `name` CHECK 1–120; `email` CHECK 3–255; `company` CHECK 1–160; `role` CHECK length <= 120; `agent_count` CHECK length <= 40; `message` CHECK length <= 2000; `created_at`.

## Relationships

```mermaid
erDiagram
  users ||--o| profiles : has
  users ||--o{ password_reset_tokens : resets
  organizations ||--o{ organization_members : includes
  organizations ||--o{ audit_cases : owns
  audit_cases ||--o{ agents : scopes
  audit_cases ||--o{ systems : scopes
  audit_cases ||--o{ evidence : collects
  audit_cases ||--o{ access_records : maps
  audit_cases ||--o{ findings : produces
  findings ||--o{ finding_comments : discusses
  findings ||--o{ remediation_items : tracks
  audit_cases ||--o{ report_revisions : reports
  organizations ||--o{ connections : configures
```

`organization_members.user_id` is intentionally drawn without a foreign key because the schema does not declare one.

## Important queries

The data service builds SELECT statements from allow-listed columns, equality filters, and order clauses. Membership is enforced with `EXISTS` against `organization_members`. Auth queries select users by email or id and update `password_hash`. Connector persistence inserts evidence, access records, and audit events.

## Data validation

Database CHECK constraints cover organization name, case title, comment length, and audit-request field lengths. The API adds role checks and parent-organization checks. `/data/query` audit-request validation is looser than the table CHECKs, so a value that passes the API can still fail in PostgreSQL.

## Migrations

There is no migration runner or version table. `DbService.migrate()` executes the whole schema file and then the seed file on every process start. `CREATE TABLE IF NOT EXISTS` does not add columns to an existing table. Schema evolution for an already-created database is not identified in the current repository. Requires confirmation.

## Seed data

`backend/sql/seed.sql` inserts the demo organization, rules GM-01 to GM-09, and the demo case graph. Inserts are idempotent.

## Backup and recovery

No backup script, dump job, or restore procedure is present. Not identified in the current repository. Requires confirmation. Evidence files on local disk are outside PostgreSQL and would need a separate backup.
