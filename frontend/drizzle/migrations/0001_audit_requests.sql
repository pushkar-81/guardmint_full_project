CREATE TABLE public.audit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 255),
  company text NOT NULL CHECK (char_length(company) BETWEEN 1 AND 160),
  role text CHECK (char_length(role) <= 120),
  agent_count text CHECK (char_length(agent_count) <= 40),
  message text CHECK (char_length(message) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.audit_requests TO anon, authenticated;
GRANT ALL ON public.audit_requests TO service_role;
ALTER TABLE public.audit_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can submit a request" ON public.audit_requests FOR INSERT TO anon, authenticated WITH CHECK (true);