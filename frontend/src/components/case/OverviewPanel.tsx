import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errMsg, logEvent, useAgents, useFindings, useInvalidate, useMembers, useProfiles, useRoles, useSystems, useEvidence, type AuditCase } from "@/lib/db";
import { CaseStatusBadge } from "@/components/app/Status";
import { Card, Field, fmtDate, fmtDateTime, list } from "./common";
import type { Database } from "@/integrations/api/types";

type CS = Database["public"]["Enums"]["case_status"];
const FLOW: CS[] = ["draft", "scoped", "collecting", "reviewing", "approved", "delivered", "closed"];

export function OverviewPanel({ c }: { c: AuditCase }) {
  const { canOperate, userId } = useRoles();
  const inv = useInvalidate();
  const agents = useAgents(c.id).data ?? [];
  const systems = useSystems(c.id).data ?? [];
  const evidence = useEvidence(c.id).data ?? [];
  const findings = useFindings(c.id).data ?? [];
  const members = useMembers(c.org_id).data ?? [];
  const profiles = useProfiles().data ?? [];
  const editable = canOperate(c.org_id) && (c.status === "draft" || c.status === "scoped");
  const [s, setS] = useState({
    title: c.title, audit_owner: c.audit_owner ?? "", environments: c.environments.join(", "), period_start: c.period_start ?? "", period_end: c.period_end ?? "",
    excluded_systems: c.excluded_systems ?? "", excluded_operations: c.excluded_operations ?? "", approval_requirements: c.approval_requirements ?? "", retention_until: c.retention_until ?? "",
    operator_id: c.operator_id ?? "", reviewer_id: c.reviewer_id ?? "",
  });
  const name = (id: string | null) => (id ? profiles.find((p) => p.id === id)?.full_name || profiles.find((p) => p.id === id)?.email || "Member" : "Unassigned");
  const people = (role: string) => [...new Set(members.filter((m) => m.role === role || m.role === "admin").map((m) => m.user_id))];

  async function save() {
    if (!s.title.trim()) { toast.error("Title is required"); return; }
    if (s.period_start && s.period_end && s.period_end < s.period_start) { toast.error("Collection period ends before it starts"); return; }
    if (s.operator_id && s.operator_id === s.reviewer_id) { toast.error("Operator and reviewer must be different people"); return; }
    const { error } = await api.from("audit_cases").update({
      title: s.title.trim(), audit_owner: s.audit_owner || null, environments: list(s.environments).map((x) => x.toLowerCase()), period_start: s.period_start || null, period_end: s.period_end || null,
      excluded_systems: s.excluded_systems || null, excluded_operations: s.excluded_operations || null, approval_requirements: s.approval_requirements || null, retention_until: s.retention_until || null,
      operator_id: s.operator_id || null, reviewer_id: s.reviewer_id || null, updated_at: new Date().toISOString(),
    }).eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "case.updated", summary: "Case details updated" });
    inv("case", "cases", "audit_events");
    toast.success("Saved");
  }
  async function move(to: CS, label: string) {
    try {
      if (to === "scoped" && (agents.length === 0 || systems.length === 0)) throw new Error("Add at least one agent and one system before approving scope");
      if (to === "reviewing" && evidence.length === 0) throw new Error("Collect evidence before sending to review");
      const patch: Database["public"]["Tables"]["audit_cases"]["Update"] = { status: to, updated_at: new Date().toISOString() };
      if (to === "scoped") { patch.scope_approved_at = new Date().toISOString(); patch.scope_approved_by = userId; }
      const { error } = await api.from("audit_cases").update(patch).eq("id", c.id);
      if (error) throw error;
      await logEvent({ org_id: c.org_id, case_id: c.id, event_type: to === "scoped" ? "scope.approved" : "case.status", summary: label });
      inv("case", "cases", "audit_events");
      toast.success(label);
    } catch (e) {
      toast.error(errMsg(e));
    }
  }
  const idx = FLOW.indexOf(c.status);
  const next: Partial<Record<CS, [CS, string]>> = {
    draft: ["scoped", "Approve audit scope"], scoped: ["collecting", "Start evidence collection"], collecting: ["reviewing", "Send to review"],
    approved: ["delivered", "Mark report delivered"], delivered: ["closed", "Close case"],
  };
  const n = next[c.status];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <Card title="Scope & details" actions={editable && <Button size="sm" onClick={save}>Save changes</Button>}>
        {!editable && <p className="border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground">Scope is locked once collection begins.</p>}
        <fieldset disabled={!editable} className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Case title" htmlFor="t"><Input id="t" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} /></Field></div>
          <Field label="Audit owner" htmlFor="ao"><Input id="ao" value={s.audit_owner} onChange={(e) => setS({ ...s, audit_owner: e.target.value })} /></Field>
          <Field label="Environments" htmlFor="env" hint="Comma separated"><Input id="env" value={s.environments} onChange={(e) => setS({ ...s, environments: e.target.value })} /></Field>
          <Field label="Collection period start" htmlFor="ps"><Input id="ps" type="date" value={s.period_start} onChange={(e) => setS({ ...s, period_start: e.target.value })} /></Field>
          <Field label="Collection period end" htmlFor="pe"><Input id="pe" type="date" value={s.period_end} onChange={(e) => setS({ ...s, period_end: e.target.value })} /></Field>
          <Field label="Excluded systems" htmlFor="xs"><Input id="xs" value={s.excluded_systems} onChange={(e) => setS({ ...s, excluded_systems: e.target.value })} /></Field>
          <Field label="Excluded operations" htmlFor="xo"><Input id="xo" value={s.excluded_operations} onChange={(e) => setS({ ...s, excluded_operations: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Approval requirements" htmlFor="ar"><Textarea id="ar" rows={2} value={s.approval_requirements} onChange={(e) => setS({ ...s, approval_requirements: e.target.value })} /></Field></div>
          <Field label="Evidence retention deadline" htmlFor="rt"><Input id="rt" type="date" value={s.retention_until} onChange={(e) => setS({ ...s, retention_until: e.target.value })} /></Field>
          <div />
          <Field label="Operator">
            <Select value={s.operator_id || "none"} onValueChange={(v) => setS({ ...s, operator_id: v === "none" ? "" : v })}>
              <SelectTrigger aria-label="Operator"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="none">Unassigned</SelectItem>{people("operator").map((id) => <SelectItem key={id} value={id}>{name(id)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Reviewer" hint="Must be independent of the operator.">
            <Select value={s.reviewer_id || "none"} onValueChange={(v) => setS({ ...s, reviewer_id: v === "none" ? "" : v })}>
              <SelectTrigger aria-label="Reviewer"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="none">Unassigned</SelectItem>{people("reviewer").map((id) => <SelectItem key={id} value={id}>{name(id)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        </fieldset>
      </Card>
      <div className="space-y-6">
        <Card title="Workflow">
          <ol className="space-y-2 p-4">
            {FLOW.map((st, i) => (
              <li key={st} className="flex items-center gap-2 text-sm">
                <span className={`h-2.5 w-2.5 rounded-full ${i < idx ? "bg-primary" : i === idx ? "bg-primary ring-4 ring-primary/20" : "bg-border"}`} />
                <span className={`capitalize ${i === idx ? "font-semibold" : i > idx ? "text-muted-foreground" : ""}`}>{st}</span>
              </li>
            ))}
          </ol>
          {canOperate(c.org_id) && n && <div className="border-t p-4"><Button className="w-full" onClick={() => move(n[0], n[1])}>{n[1]}</Button></div>}
          {c.status === "reviewing" && <p className="border-t p-4 text-xs text-muted-foreground">Moves to Approved when a reviewer signs off a report revision.</p>}
        </Card>
        <Card title="At a glance">
          <dl className="space-y-2 p-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Status</dt><dd><CaseStatusBadge s={c.status} /></dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Agents</dt><dd>{agents.length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Systems</dt><dd>{systems.length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Evidence</dt><dd>{evidence.length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Findings</dt><dd>{findings.length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Scope approved</dt><dd className="text-xs">{fmtDateTime(c.scope_approved_at)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Retention until</dt><dd className="text-xs">{fmtDate(c.retention_until)}</dd></div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
