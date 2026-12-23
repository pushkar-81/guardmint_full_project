import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCard } from "@/components/landing/AuthCard";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — GuardMint" },
      { name: "description", content: "Choose a new password for your GuardMint account." },
      { property: "og:title", content: "Set a new password — GuardMint" },
      { property: "og:description", content: "Choose a new password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reset,
});

function Reset() {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    const { data: sub } = api.auth.onAuthStateChange((_event, session) => { if (session) setReady(true); });
    const t = setTimeout(() => api.auth.getSession().then(({ data }) => setReady(!!data.session)), 1500);
    return () => { sub.subscription.unsubscribe(); clearTimeout(t); };
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const p = String(fd.get("password") ?? "");
    if (p.length < 8) { toast.error("Use at least 8 characters"); return; }
    if (p !== String(fd.get("confirm") ?? "")) { toast.error("Passwords don't match"); return; }
    setBusy(true);
    const { error } = await api.auth.updateUser({ password: p });
    setBusy(false);
    if (error) {
      const m = error.message;
      toast.error(/session/i.test(m) ? "This reset link has expired. Request a new one." : /weak|easy to guess|pwned/i.test(m) ? "That password is too common. Choose a stronger one." : /different/i.test(m) ? "Choose a password different from your old one." : m);
      return;
    }
    toast.success("Password updated");
    navigate({ to: "/app" });
  }
  return (
    <AuthCard title="Set a new password" subtitle="Open this page from the link in your reset email.">
      {ready === false && (
        <p className="mb-4 rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
          This link is missing or expired. <Link to="/forgot-password" className="font-medium text-primary hover:underline">Request a new reset link</Link>.
        </p>
      )}
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5"><Label htmlFor="password">New password</Label><Input id="password" name="password" type="password" required /></div>
        <div className="space-y-1.5"><Label htmlFor="confirm">Confirm password</Label><Input id="confirm" name="confirm" type="password" required /></div>
        <Button className="w-full" disabled={busy}>Update password</Button>
      </form>
    </AuthCard>
  );
}
