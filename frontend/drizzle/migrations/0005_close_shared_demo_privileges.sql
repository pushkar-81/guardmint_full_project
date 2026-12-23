CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id,full_name,email) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.organization_members(org_id,user_id,role) VALUES ('00000000-0000-0000-0000-0000000000d1',NEW.id,'viewer')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

INSERT INTO public.organization_members(org_id,user_id,role)
SELECT DISTINCT org_id,user_id,'viewer'::app_role FROM public.organization_members
WHERE org_id='00000000-0000-0000-0000-0000000000d1' AND role IN ('operator','reviewer')
ON CONFLICT DO NOTHING;
DELETE FROM public.organization_members
WHERE org_id='00000000-0000-0000-0000-0000000000d1' AND role IN ('operator','reviewer','admin');

DROP POLICY IF EXISTS "members read org" ON public.organizations;
CREATE POLICY "members read org" ON public.organizations FOR SELECT TO authenticated USING (public.is_org_member(id));

DROP POLICY IF EXISTS "operators update" ON public.access_records;

CREATE OR REPLACE FUNCTION public.guard_evidence() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.storage_path IS NOT NULL AND split_part(NEW.storage_path, '/', 1) <> NEW.org_id::text THEN
    RAISE EXCEPTION 'Evidence file must be stored in its organization folder';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN NEW.uploaded_by := auth.uid(); END IF;
    IF NEW.processing_status = 'accepted' AND auth.uid() IS NOT NULL AND NOT public.can_review(NEW.org_id) THEN
      NEW.processing_status := 'review_needed';
    END IF;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.uploaded_by := OLD.uploaded_by; NEW.file_hash := OLD.file_hash;
    IF NEW.processing_status IS DISTINCT FROM OLD.processing_status AND NOT public.can_review(NEW.org_id) THEN
      RAISE EXCEPTION 'Only a reviewer can accept or reject evidence';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE POLICY "reviewers update" ON public.evidence FOR UPDATE TO authenticated USING (public.can_review(org_id)) WITH CHECK (public.can_review(org_id));