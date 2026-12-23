import { workspaceHead } from "@/lib/page-head";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Plus, Trash2 } from "lucide-react";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEMO_ORG_ID, errMsg, logEvent, useInvalidate, useOrgs, useRoles } from "@/lib/db";
import { CONNECTORS, CONNECTOR_CATEGORIES } from "@/lib/catalog";
import { PageHeader } from "@/components/app/Status";
import { Card, Field } from "@/components/case/common";
import { cn } from "@/lib/utils";
import { WorkflowGuide } from '@/components/app/WorkflowGuide';
import { WIZARD_GUIDES } from '@/lib/guidance';

export const Route = createFileRoute("/_authenticated/app/cases/new")({
  head: () => workspaceHead("New audit", "Define an organization, agents, source systems and approved scope for a GuardMint audit."),
  component: Wizard,
});

const STEPS = ["Organization", "AI agents", "Connected systems", "Scope & exclusions", "Evidence method", "Review & approve"];
type AgentDraft = { name: string; purpose: string; owner: string; environment: string; identity: string };
const emptyAgent: AgentDraft = { name: "", purpose: "", owner: "", environment: "production", identity: "" };

function Wizard() {
  const navigate = useNavigate();
  const inv = useInvalidate();
  const orgs = (useOrgs().data ?? []).filter((o) => o.id !== DEMO_ORG_ID);
  const { canOperate } = useRoles();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [org, setOrg] = useState({ existing: "new", name: "", industry: "", contact: "", owner: "", title: "" });
  const [agents, setAgents] = useState<AgentDraft[]>([{ ...emptyAgent }]);
  const [systems, setSystems] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [customSystems, setCustomSystems] = useState<string[]>([]);
  const [resources, setResources] = useState("");
  const [scope, setScope] = useState({ staging: true, production: false, start: "", end: "", exSystems: "", exOps: "", approvals: "", retention: "" });
  const [method, setMethod] = useState("manual");

  function validate(i: number): string | null {
    if (i === 0) {
      if (org.existing === "new" && !org.name.trim()) return "Organization name is required";
      if (!org.title.trim()) return "Give the audit case a title";
    }
    if (i === 1 && (agents.length === 0 || agents.some((a) => !a.name.trim()))) return "Each agent needs a name";
    if (i === 2 && systems.length + customSystems.length === 0) return "Select at least one system";
    if (i === 3) {
      if (!scope.staging && !scope.production) return "Choose at least one environment";
      if (!scope.start || !scope.end) return "Set the audit time window";
      if (scope.end < scope.start) return "Window ends before it starts";
    }
    return null;
  }
  function next() {
    const e = validate(step);
    if (e) { toast.error(e); return; }
    setStep(step + 1);
  }

  async function approve() {
    for (let i = 0; i < 5; i++) { const e = validate(i); if (e) { setStep(i); { toast.error(e); return; } } }
    setBusy(true);
    try {
      const { data: u } = await api.auth.getUser();
      let orgId = org.existing;
      if (org.existing === "new") {
        const newId = crypto.randomUUID();
        const { error } = await api.from("organizations").insert({ id: newId, name: org.name.trim(), industry: org.industry || null, primary_contact: org.contact || null, created_by: u.user!.id });
        if (error) throw error;
        orgId = newId;
      } else if (!canOperate(orgId)) throw new Error("You need the operator role in that organization");
      const envs = [scope.staging && "staging", scope.production && "production"].filter(Boolean) as string[];
      const { data: c, error } = await api.from("audit_cases").insert({
        org_id: orgId, title: org.title.trim(), status: "scoped", audit_owner: org.owner || null, environments: envs, period_start: scope.start, period_end: scope.end,
        excluded_systems: scope.exSystems || null, excluded_operations: scope.exOps || null, approval_requirements: scope.approvals || null, retention_until: scope.retention || null,
        collection_method: method, scope_approved_at: new Date().toISOString(), scope_approved_by: u.user!.id, operator_id: u.user!.id, created_by: u.user!.id,
      }).select().single();
      if (error) throw error;
      const a = await api.from("agents").insert(agents.map((x) => ({ org_id: orgId, case_id: c.id, name: x.name.trim(), purpose: x.purpose || null, owner: x.owner || null, environment: x.environment, identity: x.identity || null })));
      if (a.error) throw a.error;
      const sys = [...systems.map((k) => CONNECTORS.find((x) => x.key === k)!).map((x) => ({ connector_key: x.key, name: x.name, category: x.category })), ...customSystems.map((n) => ({ connector_key: null, name: n, category: "Custom" }))];
      const s = await api.from("systems").insert(sys.map((x) => ({ ...x, org_id: orgId, case_id: c.id, resources_included: resources || null })));
      if (s.error) throw s.error;
      await logEvent({ org_id: orgId, case_id: c.id, event_type: "case.created", summary: `Audit case created: ${c.title}` });
      await logEvent({ org_id: orgId, case_id: c.id, event_type: "scope.approved", summary: `Scope approved: ${agents.length} agent(s), ${sys.length} system(s), ${envs.join(" + ")}` });
      await inv("cases", "orgs", "memberships", "agents", "systems", "audit_events");
      toast.success("Audit case created");
      navigate({ to: "/app/cases/$caseId", params: { caseId: c.id } });
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const setAgent = (i: number, k: keyof AgentDraft, v: string) => setAgents(agents.map((a, j) => (j === i ? { ...a, [k]: v } : a)));

  return (
    <div>
      <PageHeader title="Create audit case" description="Scope is approved before any evidence is collected." />
      <ol className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {STEPS.map((s, i) => (
          <li key={s} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-xs", i === step ? "border-primary bg-accent font-medium text-accent-foreground" : i < step ? "text-foreground" : "text-muted-foreground")}>
            <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px]", i < step ? "bg-primary text-primary-foreground" : "border")}>{i < step ? <Check className="h-3 w-3" /> : i + 1}</span>
            <span className="truncate">{s}</span>
          </li>
        ))}
      </ol>
      {WIZARD_GUIDES[step] && <WorkflowGuide key={step} guide={WIZARD_GUIDES[step]} />}
      <Card>
        <div className="p-6">
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Organization">
                <Select value={org.existing} onValueChange={(v) => setOrg({ ...org, existing: v })}>
                  <SelectTrigger aria-label="Organization"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="new">New organization…</SelectItem>{orgs.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Audit case title" htmlFor="title"><Input id="title" value={org.title} onChange={(e) => setOrg({ ...org, title: e.target.value })} placeholder="e.g. Sales Copilot pre-launch review" /></Field>
              {org.existing === "new" && <>
                <Field label="Organization name" htmlFor="on"><Input id="on" value={org.name} onChange={(e) => setOrg({ ...org, name: e.target.value })} /></Field>
                <Field label="Industry" htmlFor="ind"><Input id="ind" value={org.industry} onChange={(e) => setOrg({ ...org, industry: e.target.value })} /></Field>
                <Field label="Primary contact" htmlFor="pc"><Input id="pc" value={org.contact} onChange={(e) => setOrg({ ...org, contact: e.target.value })} /></Field>
              </>}
              <Field label="Audit owner" htmlFor="ao"><Input id="ao" value={org.owner} onChange={(e) => setOrg({ ...org, owner: e.target.value })} /></Field>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-4">
              {agents.map((a, i) => (
                <div key={i} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_1fr_1fr_9rem_1fr_auto] sm:items-end">
                  <Field label="Agent name"><Input value={a.name} onChange={(e) => setAgent(i, "name", e.target.value)} aria-label="Agent name" /></Field>
                  <Field label="Purpose"><Input value={a.purpose} onChange={(e) => setAgent(i, "purpose", e.target.value)} aria-label="Agent purpose" /></Field>
                  <Field label="Owner"><Input value={a.owner} onChange={(e) => setAgent(i, "owner", e.target.value)} aria-label="Agent owner" /></Field>
                  <Field label="Environment">
                    <Select value={a.environment} onValueChange={(v) => setAgent(i, "environment", v)}><SelectTrigger aria-label="Agent environment"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="staging">Staging</SelectItem><SelectItem value="production">Production</SelectItem></SelectContent></Select>
                  </Field>
                  <Field label="Identity / service account"><Input value={a.identity} onChange={(e) => setAgent(i, "identity", e.target.value)} aria-label="Agent identity" /></Field>
                  <Button variant="ghost" size="icon" aria-label="Remove agent" disabled={agents.length === 1} onClick={() => setAgents(agents.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button variant="outline" onClick={() => setAgents([...agents, { ...emptyAgent }])}><Plus className="mr-1 h-4 w-4" />Add another agent</Button>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {CONNECTOR_CATEGORIES.map((cat) => (
                  <div key={cat}>
                    <div className="mb-2 text-xs font-semibold text-muted-foreground">{cat}</div>
                    {CONNECTORS.filter((x) => x.category === cat).map((x) => (
                      <label key={x.key} className="flex items-center gap-2 py-1 text-sm">
                        <Checkbox checked={systems.includes(x.key)} onCheckedChange={(v) => setSystems(v ? [...systems, x.key] : systems.filter((s) => s !== x.key))} />
                        {x.name}
                      </label>
                    ))}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input placeholder="Custom system name" value={custom} onChange={(e) => setCustom(e.target.value)} className="max-w-xs" />
                <Button variant="outline" onClick={() => { if (custom.trim()) { setCustomSystems([...customSystems, custom.trim()]); setCustom(""); } }}>Add custom</Button>
              </div>
              {customSystems.length > 0 && <p className="text-sm">Custom: {customSystems.join(", ")}</p>}
              <Field label="Resources included" htmlFor="res" hint="e.g. Tickets, Accounts, Lambda refund-service"><Input id="res" value={resources} onChange={(e) => setResources(e.target.value)} /></Field>
            </div>
          )}
          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>Environments</Label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 text-sm"><Checkbox checked={scope.staging} onCheckedChange={(v) => setScope({ ...scope, staging: !!v })} />Staging</label>
                  <label className="flex items-center gap-2 text-sm"><Checkbox checked={scope.production} onCheckedChange={(v) => setScope({ ...scope, production: !!v })} />Production</label>
                </div>
              </div>
              <Field label="Audit window start" htmlFor="ws"><Input id="ws" type="date" value={scope.start} onChange={(e) => setScope({ ...scope, start: e.target.value })} /></Field>
              <Field label="Audit window end" htmlFor="we"><Input id="we" type="date" value={scope.end} onChange={(e) => setScope({ ...scope, end: e.target.value })} /></Field>
              <Field label="Excluded systems" htmlFor="xs"><Input id="xs" value={scope.exSystems} onChange={(e) => setScope({ ...scope, exSystems: e.target.value })} /></Field>
              <Field label="Excluded operations" htmlFor="xo"><Input id="xo" value={scope.exOps} onChange={(e) => setScope({ ...scope, exOps: e.target.value })} /></Field>
              <div className="sm:col-span-2"><Field label="Approval requirements" htmlFor="ar"><Textarea id="ar" rows={2} value={scope.approvals} onChange={(e) => setScope({ ...scope, approvals: e.target.value })} placeholder="Which actions must have a human approver in the downstream system?" /></Field></div>
              <Field label="Evidence retention deadline" htmlFor="rt"><Input id="rt" type="date" value={scope.retention} onChange={(e) => setScope({ ...scope, retention: e.target.value })} /></Field>
            </div>
          )}
          {step === 4 && (
            <RadioGroup value={method} onValueChange={setMethod} className="grid gap-3 md:grid-cols-3">
              {[["api", "Connect via API/OAuth", "Read-only connector. Real providers aren't configured yet — demo connections only."], ["manual", "Upload evidence manually", "CSV/JSON exports, PDFs and screenshots."], ["both", "Use both methods", "Connections where available, uploads elsewhere."]].map(([v, t, d]) => (
                <label key={v} className={cn("cursor-pointer rounded-lg border p-4", method === v && "border-primary bg-accent")}>
                  <div className="flex items-center gap-2 font-medium"><RadioGroupItem value={v!} />{t}</div>
                  <p className="mt-1 text-xs text-muted-foreground">{d}</p>
                </label>
              ))}
            </RadioGroup>
          )}
          {step === 5 && (
            <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Organization", org.existing === "new" ? org.name : orgs.find((o) => o.id === org.existing)?.name],
                ["Case", org.title],
                ["Agents", agents.map((a) => a.name).join(", ")],
                ["Systems", [...systems.map((k) => CONNECTORS.find((x) => x.key === k)?.name), ...customSystems].join(", ")],
                ["Environments", [scope.staging && "Staging", scope.production && "Production"].filter(Boolean).join(", ")],
                ["Window", `${scope.start} → ${scope.end}`],
                ["Excluded", [scope.exSystems, scope.exOps].filter(Boolean).join("; ") || "None"],
                ["Evidence method", method],
              ].map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v || "—"}</dd></div>)}
              <p className="text-xs text-muted-foreground sm:col-span-2">Approving records your approval of this scope in the audit history. You'll be the case operator; assign an independent reviewer in the case.</p>
            </dl>
          )}
        </div>
        <div className="flex justify-between border-t p-4">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          {step < 5 ? <Button onClick={next}>Continue</Button> : <Button onClick={approve} disabled={busy}>{busy ? "Creating…" : "Approve scope & create case"}</Button>}
        </div>
      </Card>
    </div>
  );
}
