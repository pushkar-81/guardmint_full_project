import { workspaceHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useInvalidate, useMemberships, useOrgs, useProfiles, useSession } from "@/lib/db";
import { PageHeader, Pill } from "@/components/app/Status";
import { Card, Field } from "@/components/case/common";

export const Route = createFileRoute("/_authenticated/app/profile")({
  head: () => workspaceHead("Profile", "Manage your GuardMint profile and view organization audit responsibilities."),
  component: Profile,
});

function Profile() {
  const user = useSession().data;
  const profile = (useProfiles().data ?? []).find((p) => p.id === user?.id);
  if (!user || !profile) return null;
  return <ProfileForm key={profile.id} id={profile.id} email={user.email ?? ""} name={profile.full_name ?? ""} title={profile.title ?? ""} />;
}

function ProfileForm({ id, email, name, title }: { id: string; email: string; name: string; title: string }) {
  const inv = useInvalidate();
  const [s, setS] = useState({ name, title });
  const [pw, setPw] = useState({ current: "", next: "" });
  const mem = useMemberships().data ?? [];
  const orgs = useOrgs().data ?? [];
  async function save() {
    const { error } = await api.from("profiles").update({ full_name: s.name.trim().slice(0, 100) || null, title: s.title.trim().slice(0, 100) || null }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    inv("profiles");
    toast.success("Profile saved");
  }
  async function changePw() {
    if (pw.next.length < 8) { toast.error("Use at least 8 characters"); return; }
    const { error } = await api.auth.updateUser({ password: pw.next, current_password: pw.current } as { password: string });
    if (error) { toast.error(error.message); return; }
    setPw({ current: "", next: "" });
    toast.success("Password changed");
  }
  return (
    <div>
      <PageHeader title="Profile" description={email} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Details" actions={<Button size="sm" onClick={save}>Save</Button>}>
          <div className="grid gap-4 p-4">
            <Field label="Full name" htmlFor="n"><Input id="n" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} /></Field>
            <Field label="Job title" htmlFor="t"><Input id="t" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} /></Field>
          </div>
        </Card>
        <Card title="Roles">
          <ul className="divide-y">
            {orgs.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
                <span>{o.name}</span>
                <span className="flex gap-1">{mem.filter((m) => m.org_id === o.id).map((m) => <Pill key={m.id} t="primary">{m.role}</Pill>)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Change password">
          <div className="grid gap-4 p-4">
            <Field label="Current password" htmlFor="cp"><Input id="cp" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="New password" htmlFor="np"><Input id="np" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <Button variant="outline" onClick={changePw}>Update password</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
