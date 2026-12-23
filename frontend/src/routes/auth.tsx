import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { api } from "@/integrations/api/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCard, GoogleIcon } from "@/components/landing/AuthCard";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — GuardMint" },
      { name: "description", content: "Sign in to the GuardMint audit workbench." },
      { property: "og:title", content: "Sign in — GuardMint" },
      { property: "og:description", content: "Sign in to the GuardMint audit workbench." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(8, "At least 8 characters").max(72),
  name: z.string().trim().max(100).optional(),
});

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  // Coming back from Google/Lovable (or already signed in): go straight to the workspace.
  useEffect(() => {
    api.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/app" }); });
    const { data: sub } = api.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) navigate({ to: "/app" });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
      name: mode === "signup" ? fd.get("name") : undefined,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await api.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: window.location.origin + "/app", data: { full_name: parsed.data.name ?? "" } },
        });
        if (error) throw error;
        // An existing account (e.g. created with Google) returns a user with no identities and sends no email.
        if (data.user && (data.user.identities?.length ?? 0) === 0) {
          toast.error("An account with this email already exists. Sign in with Google or Lovable, or use “Forgot password?” to set a password.");
          setMode("signin");
          return;
        }
        if (!data.session) setSent(true);
        else navigate({ to: "/app" });
      } else {
        const { error } = await api.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes("invalid login")) throw new Error("Wrong email or password. If you signed up with Google or Lovable, use that button, or set a password with “Forgot password?”.");
          if (msg.includes("not confirmed")) throw new Error("Please confirm your email first — check your inbox for the link.");
          throw error;
        }
        navigate({ to: "/app" });
      }
    } catch (err) {
      const m = err instanceof Error ? err.message : "Sign-in failed";
      toast.error(/weak|easy to guess|pwned/i.test(m) ? "That password is too common. Choose a stronger one (mix words, numbers and symbols)." : m);
    } finally {
      setBusy(false);
    }
  }

  async function oauth(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/auth" });
    if (result.error) {
      toast.error("Sign-in failed. Please try again.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/app" });
  }

  if (sent) {
    return (
      <AuthCard title="Check your email" subtitle="We sent a confirmation link. Open it to activate your account, then sign in.">
        <Button variant="outline" className="w-full" onClick={() => { setSent(false); setMode("signin"); }}>Back to sign in</Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={mode === "signin" ? "Sign in" : "Create your account"}
      subtitle={mode === "signin" ? "Welcome back to the audit workbench." : "New accounts get access to the synthetic demo case."}
    >
      <div className="grid gap-2">
        <Button type="button" variant="outline" className="w-full" onClick={() => oauth("google")}>
          <GoogleIcon /> Continue with Google
        </Button>
        <Button type="button" variant="outline" className="w-full" onClick={() => oauth("lovable")}>
          <LovableMark className="h-[18px] w-[18px]" /> Continue with Lovable
        </Button>
      </div>
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        {mode === "signup" && (
          <div className="space-y-1.5"><Label htmlFor="name">Full name</Label><Input id="name" name="name" autoComplete="name" /></div>
        )}
        <div className="space-y-1.5"><Label htmlFor="email">Work email</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {mode === "signin" && <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>}
          </div>
          <Input id="password" name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "signin" ? "New to GuardMint?" : "Already have an account?"}{" "}
        <button className="font-medium text-primary hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </AuthCard>
  );
}
