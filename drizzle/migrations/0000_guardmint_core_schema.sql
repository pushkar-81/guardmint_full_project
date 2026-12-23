
CREATE TYPE public.app_role AS ENUM ('admin','operator','reviewer','viewer');
CREATE TYPE public.case_status AS ENUM ('draft','scoped','collecting','reviewing','approved','delivered','closed');
CREATE TYPE public.verification_status AS ENUM ('verified','reported','unknown','na');
CREATE TYPE public.severity AS ENUM ('critical','high','medium','low');
CREATE TYPE public.finding_status AS ENUM ('proposed','confirmed','rejected','more_evidence','unknown');
CREATE TYPE public.remediation_status AS ENUM ('open','customer_working','evidence_submitted','recheck_required','verified_closed');

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  industry text, primary_contact text,
  is_demo boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text, email text, title text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, user_id, role)
);
CREATE INDEX ON public.organization_members(user_id);

CREATE OR REPLACE FUNCTION public.is_org_member(_org uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.organization_members WHERE org_id = _org AND user_id = auth.uid())
$$;
CREATE OR REPLACE FUNCTION public.has_org_role(_org uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.organization_members WHERE org_id = _org AND user_id = auth.uid() AND role = _role)
$$;
CREATE OR REPLACE FUNCTION public.can_operate(_org uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_org_role(_org,'admin') OR public.has_org_role(_org,'operator')
$$;
CREATE OR REPLACE FUNCTION public.can_review(_org uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_org_role(_org,'admin') OR public.has_org_role(_org,'reviewer')
$$;

CREATE TABLE public.audit_cases (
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
CREATE INDEX ON public.audit_cases(org_id);

CREATE TABLE public.agents (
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
CREATE INDEX ON public.agents(org_id); CREATE INDEX ON public.agents(case_id);

CREATE TABLE public.systems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  connector_key text, name text NOT NULL, category text, resources_included text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.systems(org_id); CREATE INDEX ON public.systems(case_id);

CREATE TABLE public.connections (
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

CREATE TABLE public.evidence (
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
CREATE INDEX ON public.evidence(org_id); CREATE INDEX ON public.evidence(case_id);

CREATE TABLE public.access_records (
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
CREATE INDEX ON public.access_records(org_id); CREATE INDEX ON public.access_records(case_id);
CREATE INDEX ON public.access_records(agent_id); CREATE INDEX ON public.access_records(evidence_id);

CREATE TABLE public.approval_controls (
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
CREATE INDEX ON public.approval_controls(org_id); CREATE INDEX ON public.approval_controls(case_id);
CREATE INDEX ON public.approval_controls(access_record_id); CREATE INDEX ON public.approval_controls(evidence_id);

CREATE TABLE public.audit_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL, version integer NOT NULL DEFAULT 1,
  title text NOT NULL, description text NOT NULL,
  severity public.severity NOT NULL, enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (code, version)
);

CREATE TABLE public.findings (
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
CREATE INDEX ON public.findings(org_id); CREATE INDEX ON public.findings(case_id); CREATE INDEX ON public.findings(agent_id);

CREATE TABLE public.finding_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  finding_id uuid NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid(),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.finding_comments(org_id); CREATE INDEX ON public.finding_comments(finding_id);

CREATE TABLE public.report_revisions (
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
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (case_id, revision)
);
CREATE INDEX ON public.report_revisions(org_id); CREATE INDEX ON public.report_revisions(case_id);

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  finding_id uuid REFERENCES public.findings(id) ON DELETE CASCADE,
  report_revision_id uuid REFERENCES public.report_revisions(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL DEFAULT auth.uid(),
  decision text NOT NULL, comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.reviews(org_id); CREATE INDEX ON public.reviews(case_id);
CREATE INDEX ON public.reviews(finding_id); CREATE INDEX ON public.reviews(report_revision_id);

CREATE TABLE public.remediation_items (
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
CREATE INDEX ON public.remediation_items(org_id); CREATE INDEX ON public.remediation_items(case_id); CREATE INDEX ON public.remediation_items(finding_id);

CREATE TABLE public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_id uuid REFERENCES public.audit_cases(id) ON DELETE CASCADE,
  actor_id uuid DEFAULT auth.uid(),
  event_type text NOT NULL, summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.audit_events(org_id); CREATE INDEX ON public.audit_events(case_id); CREATE INDEX ON public.audit_events(created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations, public.profiles, public.organization_members, public.audit_cases,
  public.agents, public.systems, public.connections, public.evidence, public.access_records, public.approval_controls,
  public.findings, public.finding_comments, public.report_revisions, public.reviews, public.remediation_items TO authenticated;
GRANT SELECT, INSERT ON public.audit_events TO authenticated;
GRANT SELECT ON public.audit_rules TO authenticated;
GRANT ALL ON public.organizations, public.profiles, public.organization_members, public.audit_cases, public.agents, public.systems,
  public.connections, public.evidence, public.access_records, public.approval_controls, public.audit_rules, public.findings,
  public.finding_comments, public.report_revisions, public.reviews, public.remediation_items, public.audit_events TO service_role;

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members read org" ON public.organizations FOR SELECT TO authenticated USING (public.is_org_member(id) OR created_by = auth.uid());
CREATE POLICY "users create org" ON public.organizations FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() AND is_demo = false);
CREATE POLICY "admins update org" ON public.organizations FOR UPDATE TO authenticated USING (public.has_org_role(id,'admin') AND is_demo = false);
CREATE POLICY "admins delete org" ON public.organizations FOR DELETE TO authenticated USING (public.has_org_role(id,'admin') AND is_demo = false);

CREATE POLICY "read own or co-member profiles" ON public.profiles FOR SELECT TO authenticated USING (
  id = auth.uid() OR EXISTS (SELECT 1 FROM public.organization_members a JOIN public.organization_members b ON a.org_id = b.org_id
    WHERE a.user_id = auth.uid() AND b.user_id = profiles.id));
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "members read members" ON public.organization_members FOR SELECT TO authenticated USING (public.is_org_member(org_id));
CREATE POLICY "admins add members" ON public.organization_members FOR INSERT TO authenticated WITH CHECK (public.has_org_role(org_id,'admin'));
CREATE POLICY "admins remove members" ON public.organization_members FOR DELETE TO authenticated USING (public.has_org_role(org_id,'admin') AND user_id <> auth.uid());

CREATE POLICY "read rules" ON public.audit_rules FOR SELECT TO authenticated USING (true);

CREATE POLICY "members read events" ON public.audit_events FOR SELECT TO authenticated USING (public.is_org_member(org_id));
CREATE POLICY "members write events" ON public.audit_events FOR INSERT TO authenticated WITH CHECK (public.is_org_member(org_id) AND actor_id = auth.uid());

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['audit_cases','agents','systems','connections','evidence','access_records','approval_controls'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "members read" ON public.%I FOR SELECT TO authenticated USING (public.is_org_member(org_id))', t);
    EXECUTE format('CREATE POLICY "operators insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.can_operate(org_id))', t);
    EXECUTE format('CREATE POLICY "operators update" ON public.%I FOR UPDATE TO authenticated USING (public.can_operate(org_id)) WITH CHECK (public.can_operate(org_id))', t);
    EXECUTE format('CREATE POLICY "operators delete" ON public.%I FOR DELETE TO authenticated USING (public.can_operate(org_id))', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['findings','finding_comments','report_revisions','reviews','remediation_items'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "members read" ON public.%I FOR SELECT TO authenticated USING (public.is_org_member(org_id))', t);
    EXECUTE format('CREATE POLICY "team insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.can_operate(org_id) OR public.can_review(org_id))', t);
    EXECUTE format('CREATE POLICY "team update" ON public.%I FOR UPDATE TO authenticated USING (public.can_operate(org_id) OR public.can_review(org_id)) WITH CHECK (public.can_operate(org_id) OR public.can_review(org_id))', t);
    IF t <> 'report_revisions' THEN
      EXECUTE format('CREATE POLICY "operators delete" ON public.%I FOR DELETE TO authenticated USING (public.can_operate(org_id))', t);
    END IF;
  END LOOP;
END $$;
CREATE POLICY "reviews by self" ON public.reviews AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (reviewer_id = auth.uid() AND public.can_review(org_id));
CREATE POLICY "comments by self" ON public.finding_comments AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());

CREATE OR REPLACE FUNCTION public.guard_finding_decision() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT public.can_review(NEW.org_id) THEN
      RAISE EXCEPTION 'Only a reviewer can record a finding decision';
    END IF;
    NEW.decided_by := auth.uid();
    NEW.decided_at := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER findings_decision BEFORE UPDATE ON public.findings FOR EACH ROW EXECUTE FUNCTION public.guard_finding_decision();

CREATE OR REPLACE FUNCTION public.guard_report_revision() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE op uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' THEN RAISE EXCEPTION 'New report revisions start as draft'; END IF;
    RETURN NEW;
  END IF;
  IF OLD.status = 'approved' THEN
    IF NEW.status = 'superseded' AND NEW.snapshot = OLD.snapshot AND NEW.leadership_decision IS NOT DISTINCT FROM OLD.leadership_decision THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Approved report revisions are frozen; create a new revision';
  END IF;
  IF OLD.status = 'superseded' THEN RAISE EXCEPTION 'Superseded revisions cannot change'; END IF;
  IF NEW.status = 'approved' THEN
    IF NOT public.can_review(NEW.org_id) THEN RAISE EXCEPTION 'Only a reviewer can approve a report'; END IF;
    SELECT operator_id INTO op FROM public.audit_cases WHERE id = NEW.case_id;
    IF op IS NOT NULL AND op = auth.uid() THEN RAISE EXCEPTION 'The case operator cannot approve their own report'; END IF;
    IF NEW.leadership_decision IS NULL THEN RAISE EXCEPTION 'A leadership decision is required'; END IF;
    NEW.approved_by := auth.uid();
    NEW.approved_at := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER report_revision_guard BEFORE INSERT OR UPDATE ON public.report_revisions FOR EACH ROW EXECUTE FUNCTION public.guard_report_revision();

CREATE OR REPLACE FUNCTION public.guard_remediation() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'verified_closed' AND (TG_OP = 'INSERT' OR OLD.status <> 'verified_closed') THEN
    IF NOT public.can_review(NEW.org_id) THEN RAISE EXCEPTION 'Only a reviewer can verify and close remediation'; END IF;
    IF NEW.recheck_evidence IS NULL OR char_length(trim(NEW.recheck_evidence)) = 0 THEN
      RAISE EXCEPTION 'Recheck evidence is required before closing';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER remediation_guard BEFORE INSERT OR UPDATE ON public.remediation_items FOR EACH ROW EXECUTE FUNCTION public.guard_remediation();

CREATE OR REPLACE FUNCTION public.guard_export_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.event_type = 'report.exported' THEN
    IF NOT EXISTS (SELECT 1 FROM public.report_revisions WHERE id = (NEW.metadata->>'revision_id')::uuid AND status = 'approved' AND org_id = NEW.org_id) THEN
      RAISE EXCEPTION 'Only approved report revisions can be exported';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER export_guard BEFORE INSERT ON public.audit_events FOR EACH ROW EXECUTE FUNCTION public.guard_export_event();

CREATE OR REPLACE FUNCTION public.handle_new_org() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.created_by IS NOT NULL THEN
    INSERT INTO public.organization_members(org_id,user_id,role) VALUES (NEW.id,NEW.created_by,'admin'),(NEW.id,NEW.created_by,'operator')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER on_org_created AFTER INSERT ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.handle_new_org();

INSERT INTO public.organizations(id,name,industry,primary_contact,is_demo) VALUES
 ('00000000-0000-0000-0000-0000000000d1','ExampleCloud SaaS','B2B Software','Jordan Lee (Head of Security)',true);

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id,full_name,email) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.organization_members(org_id,user_id,role) VALUES
   ('00000000-0000-0000-0000-0000000000d1',NEW.id,'operator'),
   ('00000000-0000-0000-0000-0000000000d1',NEW.id,'reviewer')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.audit_rules(code,version,title,description,severity) VALUES
 ('GM-01',1,'Agent or identity owner missing','Every agent and its identity must have a named accountable owner.','high'),
 ('GM-02',1,'Shared identity across agents or people','An identity used by more than one agent or person breaks attribution.','high'),
 ('GM-03',1,'Access exceeds intended business purpose','Configured access includes actions not listed in the agent''s intended actions.','medium'),
 ('GM-04',1,'Access beyond authorised environment','Access exists in an environment outside the approved audit scope.','high'),
 ('GM-05',1,'Sensitive action without verified downstream approval','A sensitive action has no verified, downstream-enforced human approval.','critical'),
 ('GM-06',1,'Same principal can request and approve','Requester and approver of a sensitive action are not independent.','critical'),
 ('GM-07',1,'No verified revocation or pause owner','Nobody is evidenced as able to revoke or pause the agent.','medium'),
 ('GM-08',1,'No usable actor accountability record','Actions cannot be attributed to the agent in an audit log.','medium'),
 ('GM-09',1,'Business-critical evidence incomplete or contradictory','Evidence for a sensitive permission is missing, stale or conflicting.','high');

INSERT INTO public.audit_cases(id,org_id,title,status,audit_owner,environments,period_start,period_end,excluded_systems,excluded_operations,approval_requirements,collection_method,retention_until,scope_approved_at,is_demo)
VALUES ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000d1','Support Assistant access review','collecting','Jordan Lee',
 ARRAY['staging','production'],'2026-10-01','2026-10-31','Billing data warehouse','Bulk export, account deletion',
 'Refunds over $100 and account-level changes need a human approver in the downstream system','both','2027-04-30','2026-10-02 09:00+00',true);

INSERT INTO public.agents(id,org_id,case_id,name,description,purpose,owner,environment,identity,identity_type,connected_tools,intended_actions,sensitive_actions) VALUES
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Support Assistant',
  'LLM agent that triages and answers customer support tickets.','Resolve tier-1 support tickets and look up account context','Priya Raman (Support Ops)','production','svc-support-assistant','service_account',
  ARRAY['Zendesk','Salesforce','AWS'],ARRAY['read ticket','comment on ticket','read account','read order'],ARRAY['issue refund','update account']),
 ('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Ticket Summariser',
  'Batch job that summarises closed tickets for weekly reporting.','Summarise closed tickets',NULL,'staging','svc-support-assistant','service_account',
  ARRAY['Zendesk'],ARRAY['read ticket'],ARRAY[]::text[]);

INSERT INTO public.systems(org_id,case_id,connector_key,name,category,resources_included) VALUES
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','zendesk','Zendesk','Support','Tickets, macros, users'),
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','salesforce','Salesforce','CRM','Accounts, Cases, Orders'),
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','aws','AWS','Cloud','Lambda refund-service, S3 support-attachments');

INSERT INTO public.connections(org_id,connector_key,status,is_demo,scopes,last_collected_at) VALUES
 ('00000000-0000-0000-0000-0000000000d1','zendesk','connected',true,ARRAY['read'],'2026-10-28 10:00+00'),
 ('00000000-0000-0000-0000-0000000000d1','salesforce','connected',true,ARRAY['api','refresh_token'],'2026-10-28 10:05+00'),
 ('00000000-0000-0000-0000-0000000000d1','aws','collection_failed',true,ARRAY['SecurityAudit'],'2026-10-20 08:00+00');

INSERT INTO public.evidence(id,org_id,case_id,title,source_system,collection_method,evidence_type,collected_at,window_start,window_end,file_name,file_hash,redaction_status,processing_status,record_count,authority,is_synthetic) VALUES
 ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Zendesk API token scopes','Zendesk','api','permission_export','2026-10-28 10:00+00','2026-10-01','2026-10-31','zendesk_scopes.json','sha256:4f1a9c2e7b','not_required','accepted',4,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Zendesk staging audit log','Zendesk','api','activity_log','2026-10-28 10:02+00','2026-10-01','2026-10-31','zendesk_audit_staging.csv','sha256:9b3d11e0aa','redacted','accepted',212,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e3','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Salesforce permission set assignment','Salesforce','api','permission_export','2026-10-28 10:05+00','2026-10-01','2026-10-31','sf_permsets.json','sha256:c0ffee1234','not_required','accepted',6,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e4','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Salesforce profile export (owner copy)','Salesforce','manual','permission_export','2026-10-21 14:00+00','2026-09-01','2026-09-30','sf_profile_owner.csv','sha256:77aa21bc90','not_required','review_needed',3,'attestation',true),
 ('00000000-0000-0000-0000-0000000000e5','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','AWS IAM role policy (refund-service)','AWS','manual','policy_document','2026-10-20 08:00+00','2026-10-01','2026-10-20','iam_refund_role.json','sha256:aa0912ffee','not_required','accepted',2,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e6','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','CloudTrail invoke events','AWS','manual','activity_log','2026-10-20 08:10+00','2026-10-01','2026-10-20','cloudtrail_invoke.csv','sha256:1234abcd99','redacted','accepted',38,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e7','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Refund approval workflow screenshot','Zendesk','manual','screenshot','2026-10-22 11:00+00','2026-10-22','2026-10-22','refund_approval.png','sha256:5e5e5e5e01','not_required','accepted',1,'attestation',true),
 ('00000000-0000-0000-0000-0000000000e8','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Agent prompt configuration','Support Assistant','manual','configuration','2026-10-22 11:30+00','2026-10-22','2026-10-22','agent_prompt.json','sha256:0f0f0f0f02','redacted','accepted',1,'attestation',true),
 ('00000000-0000-0000-0000-0000000000e9','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Okta service account inventory','Okta','manual','identity_inventory','2026-10-23 09:00+00','2026-10-01','2026-10-23','okta_service_accounts.csv','sha256:abab121203','not_required','accepted',14,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000ea','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Support Ops owner attestation','Support Assistant','manual','attestation','2026-10-24 16:00+00','2026-10-24','2026-10-24','owner_attestation.pdf','sha256:cdcd343404','not_required','accepted',1,'attestation',true),
 ('00000000-0000-0000-0000-0000000000eb','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Salesforce login history','Salesforce','api','activity_log','2026-10-28 10:07+00','2026-10-01','2026-10-31','sf_login_history.csv','sha256:efef565605','redacted','accepted',96,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000ec','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Production change approval policy','Zendesk','manual','policy_document','2026-08-15 12:00+00','2026-06-01','2026-08-15','prod_approval_policy.pdf','sha256:9090787806','not_required','accepted',1,'attestation',true);

INSERT INTO public.access_records(id,org_id,case_id,agent_id,evidence_id,identity,system_name,account_role,resource,action,environment,intended_purpose,configured_permission,declared,configured,effective_status,observed_activity,grant_path,approval_required,is_sensitive,conflict) VALUES
 ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e2','svc-support-assistant','Zendesk','Agent (light)','Tickets','read ticket','staging','Read incoming tickets','tickets:read',true,true,'verified','212 reads in window','API token → Light agent role',false,false,false),
 ('00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e2','svc-support-assistant','Zendesk','Agent (light)','Tickets','comment on ticket','staging','Reply to customers','tickets:write',true,true,'verified','88 comments in window','API token → Light agent role',false,false,false),
 ('00000000-0000-0000-0000-0000000000b3','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e1','svc-support-assistant','Zendesk','Agent (light)','Users','delete user','production',NULL,'users:write',false,true,'unknown',NULL,'API token scope "write" (broad)',false,true,false),
 ('00000000-0000-0000-0000-0000000000b4','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e3','svc-support-assistant','Salesforce','Support Integration permission set','Account','read account','production','Look up customer context','Account:Read',true,true,'verified','Login history shows API sessions','Permission set → Integration user',false,false,false),
 ('00000000-0000-0000-0000-0000000000b5','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e4','svc-support-assistant','Salesforce','Support Integration permission set','Account','update account','production','Update contact details','Account:Edit',true,true,'reported',NULL,'Disputed: permission set export vs owner profile copy',true,true,true),
 ('00000000-0000-0000-0000-0000000000b6','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e3','svc-support-assistant','Salesforce','Support Integration permission set','Order','read order','production','Check order status','Order:Read',true,true,'verified',NULL,'Permission set → Integration user',false,false,false),
 ('00000000-0000-0000-0000-0000000000b7','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e5','svc-support-assistant','AWS','support-refund-role','Lambda refund-service','issue refund','production','Issue goodwill refunds','lambda:InvokeFunction',true,true,'verified','38 invokes in window','IAM role assumed via OIDC',true,true,false),
 ('00000000-0000-0000-0000-0000000000b8','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e5','svc-support-assistant','AWS','support-refund-role','S3 support-attachments','read object','staging','Read ticket attachments','s3:GetObject',true,true,'unknown',NULL,'IAM role inline policy',false,false,false),
 ('00000000-0000-0000-0000-0000000000b9','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000e2','svc-support-assistant','Zendesk','Agent (light)','Tickets','read ticket','staging','Summarise closed tickets','tickets:read',true,true,'verified','Nightly batch reads','Shared API token',false,false,false);

INSERT INTO public.approval_controls(org_id,case_id,access_record_id,evidence_id,action,requester,approver,independent,downstream_enforced,covers_exact,audit_record,bypass_possible,result,notes) VALUES
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000b7','00000000-0000-0000-0000-0000000000e7','issue refund','Support Assistant','Support Assistant (prompt checkbox)',false,NULL,NULL,true,true,'unknown','Approval is a checkbox in the agent UI; no downstream enforcement evidenced. Lambda can be invoked directly by the role.'),
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000b5','00000000-0000-0000-0000-0000000000ec','update account','Support Assistant','Support team lead',true,NULL,NULL,NULL,NULL,'unknown','Policy document predates window and describes production approvals in general terms only.'),
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000b3',NULL,'delete user',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'unknown','No approval control documented for user deletion in production.');

INSERT INTO public.audit_events(org_id,case_id,actor_id,event_type,summary) VALUES
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1',NULL,'case.created','Demo case created'),
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1',NULL,'scope.approved','Audit scope approved'),
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1',NULL,'connector.authorized','Demo connections authorised: Zendesk, Salesforce, AWS'),
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1',NULL,'evidence.collected','12 synthetic evidence records loaded');

CREATE POLICY "evidence members read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'evidence' AND public.is_org_member(((storage.foldername(name))[1])::uuid));
CREATE POLICY "evidence operators upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'evidence' AND public.can_operate(((storage.foldername(name))[1])::uuid));
CREATE POLICY "evidence operators delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'evidence' AND public.can_operate(((storage.foldername(name))[1])::uuid));
