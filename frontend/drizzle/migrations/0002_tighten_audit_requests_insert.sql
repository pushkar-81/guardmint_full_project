DROP POLICY IF EXISTS "anyone can submit a request" ON public.audit_requests;
CREATE POLICY "anyone can submit a valid request" ON public.audit_requests
FOR INSERT TO anon, authenticated
WITH CHECK (
  char_length(btrim(name)) BETWEEN 1 AND 200
  AND char_length(email) BETWEEN 3 AND 320
  AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  AND char_length(btrim(company)) BETWEEN 1 AND 200
  AND (role IS NULL OR char_length(role) <= 200)
  AND (agent_count IS NULL OR char_length(agent_count) <= 50)
  AND (message IS NULL OR char_length(message) <= 5000)
);