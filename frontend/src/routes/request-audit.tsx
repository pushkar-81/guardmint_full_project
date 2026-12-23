import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import { api } from "@/integrations/api/client";
import { SiteHeader, SiteFooter } from "@/components/landing/SiteChrome";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/request-audit")({
  head: () => ({
    meta: [
      { title: "Request an Audit — GuardMint" },
      { name: "description", content: "Request an evidence-based audit of your AI agents' access." },
      { property: "og:title", content: "Request an Audit — GuardMint" },
      { property: "og:description", content: "Request an evidence-based audit of your AI agents' access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RequestAudit,
});

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Enter a valid work email").max(255),
  company: z.string().trim().min(1, "Company is required").max(160),
  role: z.string().trim().max(120).optional(),
  agent_count: z.string().trim().max(40).optional(),
  message: z.string().trim().max(2000).optional(),
});

function RequestAudit() {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    setBusy(true);
    const { error } = await api.from("audit_requests").insert({ name: parsed.data.name, email: parsed.data.email, company: parsed.data.company, role: parsed.data.role || null, agent_count: parsed.data.agent_count || null, message: parsed.data.message || null });
    setBusy(false);
    if (error) { toast.error("Couldn't send your request. Please try again."); return; }
    setDone(true);
  }
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div>
          <h1 className="text-3xl font-bold">Request an Audit</h1>
          <p className="mt-3 text-muted-foreground">Tell us which AI agents you're planning to deploy or expand. We'll scope a read-only, evidence-based review with your team.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {["Scope agreed and approved before any collection", "Read-only access or manual evidence — your choice", "Independent reviewer sign-off on every report"].map((t) => (
              <li key={t} className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />{t}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border bg-card p-6 shadow-card">
          {done ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
              <p className="mt-3 font-semibold">Request received</p>
              <p className="mt-1 text-sm text-muted-foreground">We'll be in touch to schedule a scoping call.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="name">Name</Label><Input id="name" name="name" required /></div>
              <div className="space-y-1.5"><Label htmlFor="email">Work email</Label><Input id="email" name="email" type="email" required /></div>
              <div className="space-y-1.5"><Label htmlFor="company">Company</Label><Input id="company" name="company" required /></div>
              <div className="space-y-1.5"><Label htmlFor="role">Role</Label><Input id="role" name="role" placeholder="CISO, CTO…" /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="agent_count">How many AI agents?</Label><Input id="agent_count" name="agent_count" placeholder="e.g. 3 in production" /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="message">What should we look at?</Label><Textarea id="message" name="message" rows={4} /></div>
              <Button className="sm:col-span-2" disabled={busy}>{busy ? "Sending…" : "Send request"}</Button>
            </form>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
