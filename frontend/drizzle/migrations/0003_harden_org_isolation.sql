-- 1. Reviews and comments can only be written as yourself
DROP POLICY IF EXISTS "team insert" ON public.reviews;
DROP POLICY IF EXISTS "team insert" ON public.finding_comments;
DROP POLICY IF EXISTS "comments by self" ON public.finding_comments;
CREATE POLICY "comments by self" ON public.finding_comments FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND (public.can_operate(org_id) OR public.can_review(org_id)));

-- 2. Child rows must belong to the same organization as their case / finding
CREATE OR REPLACE FUNCTION public.enforce_case_org()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE case_org uuid;
BEGIN
  IF NEW.case_id IS NULL THEN RETURN NEW; END IF;
  SELECT org_id INTO case_org FROM public.audit_cases WHERE id = NEW.case_id;
  IF case_org IS NULL OR case_org <> NEW.org_id THEN
    RAISE EXCEPTION 'Record organization does not match its audit case';
  END IF;
  RETURN NEW;
END $$;

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['agents','systems','evidence','access_records','approval_controls','findings','remediation_items','report_revisions','reviews','audit_events'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS enforce_case_org ON public.%I', t);
    EXECUTE format('CREATE TRIGGER enforce_case_org BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.enforce_case_org()', t);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.enforce_finding_org()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f_org uuid;
BEGIN
  IF NEW.finding_id IS NULL THEN RETURN NEW; END IF;
  SELECT org_id INTO f_org FROM public.findings WHERE id = NEW.finding_id;
  IF f_org IS NULL OR f_org <> NEW.org_id THEN
    RAISE EXCEPTION 'Record organization does not match its finding';
  END IF;
  RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['finding_comments','remediation_items','reviews'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS enforce_finding_org ON public.%I', t);
    EXECUTE format('CREATE TRIGGER enforce_finding_org BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.enforce_finding_org()', t);
  END LOOP;
END $$;

-- 3. Evidence files must live in their organization's private folder; uploader is the signed-in user
CREATE OR REPLACE FUNCTION public.guard_evidence()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.storage_path IS NOT NULL AND split_part(NEW.storage_path, '/', 1) <> NEW.org_id::text THEN
    RAISE EXCEPTION 'Evidence file must be stored in its organization folder';
  END IF;
  IF TG_OP = 'INSERT' AND auth.uid() IS NOT NULL THEN NEW.uploaded_by := auth.uid(); END IF;
  IF TG_OP = 'UPDATE' THEN NEW.uploaded_by := OLD.uploaded_by; NEW.file_hash := OLD.file_hash; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_evidence ON public.evidence;
CREATE TRIGGER guard_evidence BEFORE INSERT OR UPDATE ON public.evidence FOR EACH ROW EXECUTE FUNCTION public.guard_evidence();

REVOKE EXECUTE ON FUNCTION public.enforce_case_org(), public.enforce_finding_org(), public.guard_evidence() FROM PUBLIC, anon, authenticated;