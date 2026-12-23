CREATE OR REPLACE FUNCTION public.mark_case_approved()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status IS DISTINCT FROM 'approved' THEN
    UPDATE public.audit_cases SET status = 'approved', reviewer_id = NEW.approved_by, updated_at = now()
    WHERE id = NEW.case_id AND status IN ('draft','scoped','collecting','reviewing');
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.mark_case_approved() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS mark_case_approved ON public.report_revisions;
CREATE TRIGGER mark_case_approved AFTER UPDATE ON public.report_revisions FOR EACH ROW EXECUTE FUNCTION public.mark_case_approved();
UPDATE public.audit_cases c SET status = 'approved', reviewer_id = r.approved_by
FROM public.report_revisions r WHERE r.case_id = c.id AND r.status = 'approved' AND c.status IN ('draft','scoped','collecting','reviewing');