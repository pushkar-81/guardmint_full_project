import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Play } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  errMsg, logEvent, useAccess, useAgents, useApprovals, useEvidence, useFindings, useInvalidate, useProfiles, useRoles, useRules, type AuditCase, type Finding,
} from "@/lib/db";
import { runRules, SEVERITY_ORDER, type Severity, type Verification } from "@/lib/rules";
import { Empty, FindingStatusBadge, Loading, Pill, SeverityBadge, VerificationBadge } from "@/components/app/Status";
import { Card, Field, fmtDateTime, Pager, usePaged } from "./common";
import type { Database } from "@/integrations/api/types";

type FStatus = Database["public"]["Enums"]["finding_status"];

export function FindingsPanel({ c }: { c: AuditCase }) {
  const q = useFindings(c.id);
  const agentsQ = useAgents(c.id);
  const accessQ = useAccess(c.id);
  const approvalsQ = useApprovals(c.id);
  const evidenceQ = useEvidence(c.id);
  const rulesQ = useRules();
  const { canOperate } = useRoles();
  const inv = useInvalidate();
  const [running, setRunning] = useState(false);
  const [sev, setSev] = useState("all");
  const [st, setSt] = useState("all");
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      (q.data ?? [])
        .filter((f) => (sev === "all" || f.severity === sev) && (st === "all" || f.status === st))
        .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)),
    [q.data, sev, st],
  );
  const pg = usePaged(rows, 10);

  async function run() {
    setRunning(true);
    try {
      // Always evaluate the latest stored records, never a stale or still-loading cache.
      const [ag, ac, ap, ev, ru] = await Promise.all([agentsQ.refetch(), accessQ.refetch(), approvalsQ.refetch(), evidenceQ.refetch(), rulesQ.refetch()]);
      for (const r of [ag, ac, ap, ev, ru]) if (r.error) throw r.error;
      const agents = ag.data ?? [], access = ac.data ?? [], approvals = ap.data ?? [], evidence = ev.data ?? [], rules = ru.data ?? [];
      if (!rules.length) throw new Error("No audit rules are available");
      const proposed = runRules({
        caseInfo: { environments: c.environments, period_start: c.period_start },
        rules: rules.map((r) => ({ code: r.code, version: r.version, title: r.title, severity: r.severity as Severity, enabled: r.enabled })),
        agents,
        access: access.map((r) => ({ ...r, effective_status: r.effective_status as Verification })),
        approvals: approvals.map((a) => ({ ...a, result: a.result as Verification })),
        evidence,
      });
      if (proposed.length) {
        const { error } = await api
          .from("findings")
          .upsert(proposed.map((p) => ({ ...p, org_id: c.org_id, case_id: c.id })), { onConflict: "case_id,fingerprint", ignoreDuplicates: true });
        if (error) throw error;
      }
      await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "rules.executed", summary: `Audit rules run: ${proposed.length} findings proposed`, metadata: { rules: rules.map((r) => `${r.code}@v${r.version}`) } });
      await inv("findings", "audit_events");
      toast.success(`${proposed.length} findings proposed. Existing decisions were kept.`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setRunning(false);
    }
  }

  if (q.isLoading) return <Loading />;
  const current = (q.data ?? []).find((f) => f.id === open);
  return (
    <Card
      title={`Findings (${q.data?.length ?? 0})`}
      actions={canOperate(c.org_id) && <Button size="sm" onClick={run} disabled={running}><Play className="mr-1 h-4 w-4" />{running ? "Running…" : "Run audit rules"}</Button>}
    >
      <div className="flex flex-wrap gap-2 border-b p-3">
        <Select value={sev} onValueChange={setSev}><SelectTrigger className="h-9 w-40" aria-label="Severity"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All severities</SelectItem>{SEVERITY_ORDER.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent></Select>
        <Select value={st} onValueChange={setSt}><SelectTrigger className="h-9 w-48" aria-label="Status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="proposed">Proposed</SelectItem><SelectItem value="confirmed">Confirmed</SelectItem><SelectItem value="rejected">Rejected</SelectItem><SelectItem value="more_evidence">More evidence requested</SelectItem><SelectItem value="unknown">Marked unknown</SelectItem></SelectContent></Select>
      </div>
      {rows.length === 0 ? (
        <div className="p-4"><Empty title="No findings yet">Run the audit rules to propose findings from the current evidence.</Empty></div>
      ) : (
        <>
          <ul className="divide-y">
            {pg.slice.map((f) => (
              <li key={f.id}>
                <button onClick={() => setOpen(f.id)} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left hover:bg-muted/40">
                  <SeverityBadge s={f.severity} />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{f.title}</div>
                    <div className="truncate text-xs text-muted-foreground">{f.rule_code} v{f.rule_version} · {f.system_name ?? f.identity ?? "Agent"} · confidence {f.confidence}</div>
                  </div>
                  <div className="flex items-center gap-2"><VerificationBadge v={f.evidence_status} /><FindingStatusBadge s={f.status} /></div>
                </button>
              </li>
            ))}
          </ul>
          <Pager {...pg} />
        </>
      )}
      <Sheet open={!!current} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">{current && <FindingDetail c={c} f={current} />}</SheetContent>
      </Sheet>
    </Card>
  );
}

function FindingDetail({ c, f }: { c: AuditCase; f: Finding }) {
  const { canReview, canOperate } = useRoles();
  const inv = useInvalidate();
  const evidence = useEvidence(c.id).data ?? [];
  const agents = useAgents(c.id).data ?? [];
  const rules = useRules().data ?? [];
  const profiles = useProfiles().data ?? [];
  const comments = useQuery({
    queryKey: ["finding_comments", f.id],
    queryFn: async () => {
      const { data, error } = await api.from("finding_comments").select("*").eq("finding_id", f.id).order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const [comment, setComment] = useState("");
  const [owner, setOwner] = useState(f.proposed_owner ?? "");
  const [due, setDue] = useState(f.due_date ?? "");
  const rule = rules.find((r) => r.code === f.rule_code && r.version === f.rule_version);
  const reviewer = canReview(c.org_id);

  async function decide(status: FStatus, label: string) {
    const { error } = await api.from("findings").update({ status }).eq("id", f.id);
    if (error) { toast.error(error.message); return; }
    await api.from("reviews").insert({ org_id: c.org_id, case_id: c.id, finding_id: f.id, decision: status, comment: comment.trim() || null });
    if (comment.trim()) await api.from("finding_comments").insert({ org_id: c.org_id, finding_id: f.id, body: comment.trim() });
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "finding.decided", summary: `${label}: ${f.title}`, metadata: { finding_id: f.id, status } });
    setComment("");
    inv("findings", "reviews", "finding_comments", "audit_events");
    toast.success(label);
  }
  async function addComment() {
    if (!comment.trim()) return;
    const { error } = await api.from("finding_comments").insert({ org_id: c.org_id, finding_id: f.id, body: comment.trim().slice(0, 4000) });
    if (error) { toast.error(error.message); return; }
    setComment("");
    inv("finding_comments");
  }
  async function assign() {
    const { error } = await api.from("findings").update({ proposed_owner: owner.trim() || null, due_date: due || null }).eq("id", f.id);
    if (error) { toast.error(error.message); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "finding.assigned", summary: `Owner set on "${f.title}": ${owner || "none"}` });
    inv("findings", "audit_events");
    toast.success("Owner saved");
  }
  async function track() {
    const { error } = await api.from("remediation_items").insert({ org_id: c.org_id, case_id: c.id, finding_id: f.id, owner: f.proposed_owner, corrective_action: f.recommendation, target_date: f.due_date });
    if (error) { toast.error(error.message); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "remediation.created", summary: `Remediation tracking opened for "${f.title}"` });
    inv("remediation_items", "audit_events");
    toast.success("Added to remediation tracking");
  }
  const who = (id: string) => profiles.find((p) => p.id === id)?.full_name || profiles.find((p) => p.id === id)?.email || "Team member";
  const row = (l: string, v: React.ReactNode) => <div className="grid grid-cols-[9rem_minmax(0,1fr)] gap-2 py-1 text-sm"><dt className="text-muted-foreground">{l}</dt><dd>{v || "—"}</dd></div>;

  return (
    <div className="space-y-5">
      <SheetHeader><SheetTitle className="pr-6 text-left">{f.title}</SheetTitle></SheetHeader>
      <div className="flex flex-wrap gap-2"><SeverityBadge s={f.severity} /><VerificationBadge v={f.evidence_status} /><FindingStatusBadge s={f.status} /><Pill>Confidence: {f.confidence}</Pill></div>
      <p className="text-sm">{f.description}</p>
      <dl className="divide-y rounded-lg border px-3">
        {row("Rule", `${f.rule_code} v${f.rule_version} — ${rule?.title ?? ""}`)}
        {row("Reasoning", f.reasoning)}
        {row("Agent", agents.find((a) => a.id === f.agent_id)?.name)}
        {row("Identity", f.identity)}
        {row("System", f.system_name)}
        {row("Resource", f.resource)}
        {row("Action", f.action)}
        {row("Business impact", f.business_impact)}
        {row("Recommendation", f.recommendation)}
        {row("Recheck method", f.recheck_method)}
        {row("Evidence", f.evidence_ids.length ? f.evidence_ids.map((id) => evidence.find((e) => e.id === id)?.title ?? "Removed evidence").join(", ") : "No supporting evidence")}
        {row("Decided", f.decided_at ? `${who(f.decided_by ?? "")} · ${fmtDateTime(f.decided_at)}` : null)}
      </dl>

      {(canOperate(c.org_id) || reviewer) && (
        <div className="grid grid-cols-[1fr_10rem_auto] items-end gap-2">
          <Field label="Proposed owner" htmlFor="owner"><Input id="owner" value={owner} onChange={(e) => setOwner(e.target.value)} /></Field>
          <Field label="Due date" htmlFor="due"><Input id="due" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          <Button variant="outline" onClick={assign}>Assign</Button>
        </div>
      )}

      <div className="space-y-2">
        <Field label="Comment" htmlFor="comment"><Textarea id="comment" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Reasoning for your decision, or a note for the team" /></Field>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={addComment}>Add comment</Button>
          {reviewer ? (
            <>
              <Button size="sm" onClick={() => decide("confirmed", "Finding confirmed")}>Confirm</Button>
              <Button size="sm" variant="outline" onClick={() => decide("rejected", "Finding rejected")}>Reject</Button>
              <Button size="sm" variant="outline" onClick={() => decide("more_evidence", "More evidence requested")}>Request more evidence</Button>
              <Button size="sm" variant="outline" onClick={() => decide("unknown", "Marked unknown")}>Mark unknown</Button>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">Only reviewers can record decisions.</span>
          )}
          {f.status === "confirmed" && canOperate(c.org_id) && <Button size="sm" variant="secondary" onClick={track}>Track remediation</Button>}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold">Comments</h3>
        {(comments.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">No comments yet.</p>}
        <ul className="space-y-2">
          {(comments.data ?? []).map((cm) => (
            <li key={cm.id} className="rounded-lg bg-muted/50 p-2.5 text-sm"><div className="text-xs text-muted-foreground">{who(cm.author_id)} · {fmtDateTime(cm.created_at)}</div>{cm.body}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
