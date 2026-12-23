-- GuardMint schema, ported from the original Supabase migrations.
-- Authorization that previously lived in RLS and triggers is enforced in the Node API.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN CREATE TYPE public.app_role AS ENUM ('admin','operator','reviewer','viewer'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.case_status AS ENUM ('draft','scoped','collecting','reviewing','approved','delivered','closed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.verification_status AS ENUM ('verified','reported','unknown','na'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.severity AS ENUM ('critical','high','medium','low'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.finding_status AS ENUM ('proposed','confirmed','rejected','more_evidence','unknown'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.remediation_status AS ENUM ('open','customer_working','evidence_submitted','recheck_required','verified_closed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  industry text, primary_contact text,
  is_demo boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  full_name text, email text, title text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, user_id, role)
);
CREATE INDEX IF NOT EXISTS organization_members_user_id_idx ON public.organization_members(user_id);

CREATE TABLE IF NOT EXISTS public.audit_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  status public.case_status NOT NULL DEFAULT 'draft',
  audit_owner text,
  operator_id uuid, reviewer_id uuid,
  environments text[] NOT NULL DEFAULT '{}',
  period_start date, period_end date,
  excluded_systems text, excluded_operations text, approval_requirements text,
  collection_method text NOT NULL DEFAULT 'manual',
  retention_until date,
  scope_approved_at timestamptz, scope_approved_by uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_cases_org_id_idx ON public.audit_cases(org_id);

CREATE TABLE IF NOT EXISTS public.agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  name text NOT NULL, description text, purpose text, owner text,
  environment text, identity text, identity_type text,
  connected_tools text[] NOT NULL DEFAULT '{}',
  intended_actions text[] NOT NULL DEFAULT '{}',
  sensitive_actions text[] NOT NULL DEFAULT '{}',
  audit_status text NOT NULL DEFAULT 'in_scope',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agents_org_id_idx ON public.agents(org_id);
CREATE INDEX IF NOT EXISTS agents_case_id_idx ON public.agents(case_id);

CREATE TABLE IF NOT EXISTS public.systems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  connector_key text, name text NOT NULL, category text, resources_included text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS systems_org_id_idx ON public.systems(org_id);
CREATE INDEX IF NOT EXISTS systems_case_id_idx ON public.systems(case_id);

CREATE TABLE IF NOT EXISTS public.connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  connector_key text NOT NULL,
  status text NOT NULL DEFAULT 'not_connected',
  is_demo boolean NOT NULL DEFAULT true,
  scopes text[] NOT NULL DEFAULT '{}',
  last_collected_at timestamptz, authorized_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, connector_key)
);

CREATE TABLE IF NOT EXISTS public.evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  title text NOT NULL,
  source_system text NOT NULL,
  collection_method text NOT NULL DEFAULT 'manual',
  evidence_type text NOT NULL,
  collected_at timestamptz NOT NULL DEFAULT now(),
  window_start date, window_end date,
  file_name text, file_hash text, storage_path text,
  redaction_status text NOT NULL DEFAULT 'not_required',
  processing_status text NOT NULL DEFAULT 'accepted',
  record_count integer NOT NULL DEFAULT 0,
  authority text NOT NULL DEFAULT 'authoritative',
  is_synthetic boolean NOT NULL DEFAULT false,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS evidence_org_id_idx ON public.evidence(org_id);
CREATE INDEX IF NOT EXISTS evidence_case_id_idx ON public.evidence(case_id);

CREATE TABLE IF NOT EXISTS public.access_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  agent_id uuid REFERENCES public.agents(id) ON DELETE SET NULL,
  evidence_id uuid REFERENCES public.evidence(id) ON DELETE SET NULL,
  identity text NOT NULL, system_name text NOT NULL, account_role text,
  resource text NOT NULL, action text NOT NULL, environment text NOT NULL DEFAULT 'staging',
  intended_purpose text, configured_permission text,
  declared boolean NOT NULL DEFAULT false,
  configured boolean NOT NULL DEFAULT false,
  effective_status public.verification_status NOT NULL DEFAULT 'unknown',
  observed_activity text, grant_path text,
  approval_required boolean NOT NULL DEFAULT false,
  is_sensitive boolean NOT NULL DEFAULT false,
  conflict boolean NOT NULL DEFAULT false,
  import_status text NOT NULL DEFAULT 'accepted',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS access_records_org_id_idx ON public.access_records(org_id);
CREATE INDEX IF NOT EXISTS access_records_case_id_idx ON public.access_records(case_id);
CREATE INDEX IF NOT EXISTS access_records_agent_id_idx ON public.access_records(agent_id);
CREATE INDEX IF NOT EXISTS access_records_evidence_id_idx ON public.access_records(evidence_id);

CREATE TABLE IF NOT EXISTS public.approval_controls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  access_record_id uuid REFERENCES public.access_records(id) ON DELETE CASCADE,
  evidence_id uuid REFERENCES public.evidence(id) ON DELETE SET NULL,
  action text NOT NULL,
  requester text, approver text,
  independent boolean, downstream_enforced boolean, covers_exact boolean,
  audit_record boolean, bypass_possible boolean,
  result public.verification_status NOT NULL DEFAULT 'unknown',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS approval_controls_org_id_idx ON public.approval_controls(org_id);
CREATE INDEX IF NOT EXISTS approval_controls_case_id_idx ON public.approval_controls(case_id);

CREATE TABLE IF NOT EXISTS public.audit_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL, version integer NOT NULL DEFAULT 1,
  title text NOT NULL, description text NOT NULL,
  severity public.severity NOT NULL, enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (code, version)
);

CREATE TABLE IF NOT EXISTS public.findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  agent_id uuid REFERENCES public.agents(id) ON DELETE SET NULL,
  rule_code text NOT NULL, rule_version integer NOT NULL,
  title text NOT NULL, description text,
  identity text, system_name text, resource text, action text,
  severity public.severity NOT NULL,
  confidence text NOT NULL DEFAULT 'medium',
  evidence_status public.verification_status NOT NULL DEFAULT 'unknown',
  evidence_ids uuid[] NOT NULL DEFAULT '{}',
  reasoning text, business_impact text, recommendation text,
  proposed_owner text, due_date date, recheck_method text,
  status public.finding_status NOT NULL DEFAULT 'proposed',
  decided_by uuid, decided_at timestamptz,
  fingerprint text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (case_id, fingerprint)
);
CREATE INDEX IF NOT EXISTS findings_org_id_idx ON public.findings(org_id);
CREATE INDEX IF NOT EXISTS findings_case_id_idx ON public.findings(case_id);

CREATE TABLE IF NOT EXISTS public.finding_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  finding_id uuid NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS finding_comments_finding_id_idx ON public.finding_comments(finding_id);

CREATE TABLE IF NOT EXISTS public.report_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  revision integer NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  leadership_decision text,
  decision_rationale text,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  approved_by uuid, approved_at timestamptz,
  created_by uuid,
  second_reviewed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (case_id, revision)
);
CREATE INDEX IF NOT EXISTS report_revisions_case_id_idx ON public.report_revisions(case_id);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  finding_id uuid REFERENCES public.findings(id) ON DELETE CASCADE,
  report_revision_id uuid REFERENCES public.report_revisions(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL,
  decision text NOT NULL, comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reviews_case_id_idx ON public.reviews(case_id);

CREATE TABLE IF NOT EXISTS public.remediation_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  finding_id uuid NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
  owner text, corrective_action text, target_date date,
  customer_status text,
  status public.remediation_status NOT NULL DEFAULT 'open',
  recheck_evidence text, reviewer_decision text, recheck_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS remediation_items_case_id_idx ON public.remediation_items(case_id);

CREATE TABLE IF NOT EXISTS public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  actor_id uuid,
  event_type text NOT NULL, summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_events_org_id_idx ON public.audit_events(org_id);
CREATE INDEX IF NOT EXISTS audit_events_case_id_idx ON public.audit_events(case_id);
CREATE INDEX IF NOT EXISTS audit_events_created_at_idx ON public.audit_events(created_at DESC);

CREATE TABLE IF NOT EXISTS public.audit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 255),
  company text NOT NULL CHECK (char_length(company) BETWEEN 1 AND 160),
  role text CHECK (char_length(role) <= 120),
  agent_count text CHECK (char_length(agent_count) <= 40),
  message text CHECK (char_length(message) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
