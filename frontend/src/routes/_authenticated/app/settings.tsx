import { workspaceHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  logEvent,
  useInvalidate,
  useMembers,
  useOrgs,
  useProfiles,
  useRoles,
  useRules,
  type Org,
} from "@/lib/db";
import { CONNECTORS, AVAILABILITY_LABEL } from "@/lib/catalog";
import { PageHeader, Pill, SeverityBadge } from "@/components/app/Status";
import { Card, Confirm, Field } from "@/components/case/common";

export const Route = createFileRoute("/_authenticated/app/settings")({
  head: () =>
    workspaceHead(
      "Settings",
      "Manage GuardMint organization details, audit roles and evidence policy information.",
    ),
  component: Settings,
});

const ROLE_INFO = [
  ["admin", "Administrator", "Manages users, system settings and organization configuration."],
  ["operator", "Audit Operator", "Creates cases, collects evidence and performs analysis."],
  ["reviewer", "Reviewer", "Independently reviews findings and approves reports."],
  ["viewer", "Read-only Viewer", "Views permitted cases and approved reports."],
] as const;

function Settings() {
  const orgs = useOrgs().data ?? [];
  const [orgId, setOrgId] = useState("");
  const org = orgs.find((o) => o.id === (orgId || orgs[0]?.id));
  return (
    <div>
      <PageHeader
        title="Settings"
        actions={
          <Select value={org?.id ?? ""} onValueChange={setOrgId}>
            <SelectTrigger className="w-64" aria-label="Organization">
              <SelectValue placeholder="Organization" />
            </SelectTrigger>
            <SelectContent>
              {orgs.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name}
                  {o.is_demo ? " · Demo" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      {org && (
        <Tabs defaultValue="org">
          <TabsList className="mb-6 h-auto flex-wrap justify-start">
            <TabsTrigger value="org">Organization</TabsTrigger>
            <TabsTrigger value="team">Team & roles</TabsTrigger>
            <TabsTrigger value="rules">Audit rules</TabsTrigger>
            <TabsTrigger value="retention">Retention & evidence</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>
          <TabsContent value="org">
            <OrgProfile key={org.id} org={org} />
          </TabsContent>
          <TabsContent value="team">
            <Team org={org} />
          </TabsContent>
          <TabsContent value="rules">
            <Rules />
          </TabsContent>
          <TabsContent value="retention">
            <Card title="Audit retention policy">
              <div className="space-y-2 p-4 text-sm text-muted-foreground">
                <p>
                  Each case carries its own evidence retention deadline, set during scoping and
                  editable before collection begins.
                </p>
                <p>
                  Evidence files live in private storage scoped to the organization. Deleting
                  evidence removes the file and records a metadata-only event in Audit History.
                </p>
                <p>
                  Passwords, bearer tokens and customer message bodies are rejected at import by
                  default.
                </p>
              </div>
            </Card>
          </TabsContent>
          <TabsContent value="integrations">
            <Card title="Integration configuration">
              <ul className="divide-y">
                {CONNECTORS.map((c) => (
                  <li key={c.key} className="flex justify-between px-4 py-2.5 text-sm">
                    <span>{c.name}</span>
                    <Pill>{AVAILABILITY_LABEL[c.availability]}</Pill>
                  </li>
                ))}
              </ul>
              <p className="border-t p-4 text-xs text-muted-foreground">
                Live connectors need each tool’s own secrets. GitHub, AWS, Salesforce, Zendesk,
                HubSpot and Stripe now have a read-only collection pipeline. A ChatGPT key cannot
                read those tools. Catalogue labels stay demo, manual or planned until a live pull
                actually succeeds.
              </p>
            </Card>
          </TabsContent>
          <TabsContent value="security">
            <Card title="Security settings">
              <ul className="space-y-2 p-4 text-sm text-muted-foreground">
                <li>
                  • Access is enforced in the database per organization — not by hiding buttons.
                </li>
                <li>
                  • Only reviewers can decide findings, approve reports or close remediation; case
                  operators can't approve their own report.
                </li>
                <li>
                  • Approved report revisions are frozen; only approved revisions can be exported.
                </li>
                <li>• Audit history is append-only.</li>
              </ul>
            </Card>
          </TabsContent>
          <TabsContent value="notifications">
            <Notifications />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function OrgProfile({ org }: { org: Org }) {
  const { isAdmin } = useRoles();
  const inv = useInvalidate();
  const [s, setS] = useState({
    name: org.name,
    industry: org.industry ?? "",
    contact: org.primary_contact ?? "",
  });
  const editable = isAdmin(org.id) && !org.is_demo;
  async function save() {
    if (!s.name.trim()) {
      toast.error("Name is required");
      return;
    }
    const { error } = await api
      .from("organizations")
      .update({
        name: s.name.trim(),
        industry: s.industry || null,
        primary_contact: s.contact || null,
      })
      .eq("id", org.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logEvent({
      org_id: org.id,
      event_type: "org.updated",
      summary: "Organization profile updated",
    });
    inv("orgs");
    toast.success("Saved");
  }
  return (
    <Card
      title="Organization profile"
      actions={
        editable && (
          <Button size="sm" onClick={save}>
            Save
          </Button>
        )
      }
    >
      {!editable && (
        <p className="border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
          {org.is_demo ? "The demo organization is read-only." : "Only administrators can edit."}
        </p>
      )}
      <fieldset disabled={!editable} className="grid gap-4 p-4 sm:grid-cols-3">
        <Field label="Name" htmlFor="n">
          <Input id="n" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} />
        </Field>
        <Field label="Industry" htmlFor="i">
          <Input
            id="i"
            value={s.industry}
            onChange={(e) => setS({ ...s, industry: e.target.value })}
          />
        </Field>
        <Field label="Primary contact" htmlFor="c">
          <Input
            id="c"
            value={s.contact}
            onChange={(e) => setS({ ...s, contact: e.target.value })}
          />
        </Field>
      </fieldset>
    </Card>
  );
}

function Team({ org }: { org: Org }) {
  const members = useMembers(org.id).data ?? [];
  const profiles = useProfiles().data ?? [];
  const { isAdmin, userId } = useRoles();
  const inv = useInvalidate();
  const users = [...new Set(members.map((m) => m.user_id))];
  const [addUser, setAddUser] = useState("");
  const [addRole, setAddRole] = useState("reviewer");
  const admin = isAdmin(org.id);
  async function add() {
    if (!addUser) {
      toast.error("Choose a team member");
      return;
    }
    const { error } = await api
      .from("organization_members")
      .insert({ org_id: org.id, user_id: addUser, role: addRole as "reviewer" });
    if (error) {
      toast.error(
        error.message.includes("duplicate") ? "They already have that role" : error.message,
      );
      return;
    }
    await logEvent({
      org_id: org.id,
      event_type: "member.role_added",
      summary: `Role ${addRole} granted`,
    });
    await inv("members", "memberships");
    setAddUser("");
    toast.success(`Role ${addRole} granted`);
  }
  async function remove(id: string) {
    const { error } = await api.from("organization_members").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logEvent({ org_id: org.id, event_type: "member.role_removed", summary: "Role removed" });
    inv("members", "memberships");
  }
  const candidates = profiles.filter((p) => p.id !== userId || true);
  return (
    <div className="space-y-6">
      <Card title="Roles and permissions">
        <div className="grid gap-3 p-4 md:grid-cols-4">
          {ROLE_INFO.map(([k, l, d]) => (
            <div key={k} className="rounded-lg border p-3">
              <div className="text-sm font-semibold">{l}</div>
              <p className="mt-1 text-xs text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Team members">
        <ul className="divide-y">
          {users.map((u) => {
            const p = profiles.find((x) => x.id === u);
            return (
              <li
                key={u}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{p?.full_name || p?.email || "Member"}</div>
                  <div className="truncate text-xs text-muted-foreground">{p?.email}</div>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  {members
                    .filter((m) => m.user_id === u)
                    .map((m) =>
                      admin && u !== userId ? (
                        <Confirm
                          key={m.id}
                          title="Remove this role?"
                          description="They lose the permissions this role grants in this organization."
                          action="Remove"
                          onConfirm={() => remove(m.id)}
                          trigger={
                            <button>
                              <Pill t="primary">{m.role} ×</Pill>
                            </button>
                          }
                        />
                      ) : (
                        <Pill key={m.id} t="primary">
                          {m.role}
                        </Pill>
                      ),
                    )}
                </div>
              </li>
            );
          })}
        </ul>
        {admin && !org.is_demo && (
          <div className="flex flex-wrap gap-2 border-t p-4">
            <Select value={addUser} onValueChange={setAddUser}>
              <SelectTrigger className="w-64" aria-label="Team member">
                <SelectValue placeholder="Team member…" />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.full_name || p.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={addRole} onValueChange={setAddRole}>
              <SelectTrigger className="w-40" aria-label="Role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_INFO.map(([k, l]) => (
                  <SelectItem key={k} value={k}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={add}>Grant role</Button>
            <p className="w-full text-xs text-muted-foreground">
              People appear here once they've signed up and share an organization with you (every
              account joins the demo organization).
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

function Rules() {
  const rules = useRules().data ?? [];
  return (
    <Card title="Versioned audit rules">
      <ul className="divide-y">
        {rules.map((r) => (
          <li
            key={r.id}
            className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
          >
            <span className="font-mono text-xs">
              {r.code} v{r.version}
            </span>
            <div className="min-w-0">
              <div className="font-medium">{r.title}</div>
              <div className="text-xs text-muted-foreground">{r.description}</div>
            </div>
            <SeverityBadge s={r.severity} />
          </li>
        ))}
      </ul>
      <p className="border-t p-4 text-xs text-muted-foreground">
        Rules propose findings only. A changed rule ships as a new version, and findings record the
        version that produced them.
      </p>
    </Card>
  );
}

function Notifications() {
  const [s, setS] = useState({ review: true, evidence: true, reports: true });
  return (
    <Card title="Notification preferences">
      <div className="space-y-3 p-4">
        {(
          [
            ["review", "Findings awaiting my review"],
            ["evidence", "Evidence uploaded or rejected"],
            ["reports", "Report revisions approved"],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="flex items-center justify-between text-sm">
            {l}
            <Switch
              checked={s[k]}
              onCheckedChange={(v) => {
                setS({ ...s, [k]: v });
                toast.success("Preference saved for this session");
              }}
            />
          </label>
        ))}
        <p className="text-xs text-muted-foreground">
          In-app notifications appear under the bell icon. Email notifications aren't set up yet.
        </p>
      </div>
    </Card>
  );
}
