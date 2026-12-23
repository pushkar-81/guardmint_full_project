DROP POLICY IF EXISTS "read rules" ON public.audit_rules;
CREATE POLICY "members read rules" ON public.audit_rules FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.organization_members m WHERE m.user_id = auth.uid()));
REVOKE SELECT ON public.audit_rules FROM anon;