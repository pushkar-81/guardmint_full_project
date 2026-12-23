import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCard } from "@/components/landing/AuthCard";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset password — GuardMint" },
      { name: "description", content: "Request a password reset link." },
      { property: "og:title", content: "Reset password — GuardMint" },
      { property: "og:description", content: "Request a password reset link." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Forgot,
});

function Forgot() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = z.string().trim().email().safeParse(new FormData(e.currentTarget).get("email"));
    if (!email.success) { toast.error("Enter a valid email"); return; }
    setBusy(true);
    const { error } = await api.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
  }
  return (
    <AuthCard title="Forgot password" subtitle={sent ? "If that email has an account, a reset link is on its way." : "We'll email you a link to set a new password."}>
      {!sent && (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required /></div>
          <Button className="w-full" disabled={busy}>Send reset link</Button>
        </form>
      )}
      <Link to="/auth" className="mt-6 block text-center text-sm text-primary hover:underline">Back to sign in</Link>
    </AuthCard>
  );
}
