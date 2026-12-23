import { useState } from "react";
import { toast } from "sonner";
import { FileDown, FilePlus2, Lock, Table2 } from "lucide-react";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  errMsg, logEvent, useAccess, useAgents, useApprovals, useEvidence, useFindings, useInvalidate, useOrgs, useProfiles, useRemediation, useReports, useRoles, useSystems,
  type AuditCase, type ReportRevision,
} from "@/lib/db";
import { buildSnapshot, decisionLabel, exportAccessRegister, exportPdf, type Snapshot } from "@/lib/report";
import { Empty, Loading, Pill } from "@/components/app/Status";
import { Card, Field, fmtDateTime } from "./common";
import type { Json } from "@/integrations/api/types";

export function ReportsPanel({ c }: { c: AuditCase }) {
  const q = useReports(c.id);
  const orgs = useOrgs().data ?? [];
  const srcQ = [useAgents(c.id), useSystems(c.id), useAccess(c.id), useApprovals(c.id), useFindings(c.id), useEvidence(c.id), useRemediation(c.id)] as const;
  const { canOperate } = useRoles();
  const inv = useInvalidate();
  const revisions = q.data ?? [];

  async function create() {
    // Freeze the latest stored records, never a stale or still-loading cache.
    const [ag, sy, ac, ap, fi, ev, re] = srcQ;
    const res = await Promise.all([ag.refetch(), sy.refetch(), ac.refetch(), ap.refetch(), fi.refetch(), ev.refetch(), re.refetch()]);
    const failed = res.find((r) => r.error);
    if (failed) { toast.error(errMsg(failed.error)); return; }
    const snapshot = buildSnapshot({
      orgName: orgs.find((o) => o.id === c.org_id)?.name ?? "", c,
      agents: res[0].data ?? [], systems: res[1].data ?? [], access: res[2].data ?? [], approvals: res[3].data ?? [],
      findings: res[4].data ?? [], evidence: res[5].data ?? [], remediation: res[6].data ?? [],
    });
    const next = Math.max(0, ...revisions.map((r) => r.revision)) + 1;
    const { error } = await api.from("report_revisions").insert({ org_id: c.org_id, case_id: c.id, revision: next, snapshot: snapshot as unknown as NonNullable<Json>, created_by: (await api.auth.getUser()).data.user?.id ?? null });
    if (error) { toast.error(error.message); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "report.revision_created", summary: `Report revision ${next} drafted` });
    inv("report_revisions", "audit_events");
    toast.success(`Revision ${next} drafted from current evidence`);
  }

  if (q.isLoading) return <Loading />;
  return (
    <Card title="Report revisions" actions={canOperate(c.org_id) && <Button size="sm" onClick={create}><FilePlus2 className="mr-1 h-4 w-4" />New revision from current data</Button>}>
      {revisions.length === 0 ? <div className="p-4"><Empty title="No report revisions yet">Draft a revision once findings have been reviewed.</Empty></div> : (
        <ul className="divide-y">{revisions.map((r) => <RevisionRow key={r.id} c={c} r={r} />)}</ul>
      )}
    </Card>
  );
}

function RevisionRow({ c, r }: { c: AuditCase; r: ReportRevision }) {
  const { canReview, userId } = useRoles();
  const findings = useFindings(c.id).data ?? [];
  const revisions = useReports(c.id).data ?? [];
  const profiles = useProfiles().data ?? [];
  const inv = useInvalidate();
  const [decision, setDecision] = useState(r.leadership_decision ?? "");
  const [rationale, setRationale] = useState(r.decision_rationale ?? "");
  const snap = r.snapshot as unknown as Snapshot;
  const pendingMaterial = findings.filter((f) => (f.severity === "critical" || f.severity === "high") && f.status === "proposed").length;
  const approver = profiles.find((p) => p.id === r.approved_by);
  // High-risk findings (critical/high that were not rejected) need a second, different reviewer.
  const needsSecond = findings.some((f) => (f.severity === "critical" || f.severity === "high") && f.status !== "rejected");
  const secondReviewerId = (r as unknown as { second_reviewed_by?: string | null }).second_reviewed_by ?? null;
  const secondReviewer = profiles.find((p) => p.id === secondReviewerId);

  async function recordSecondReview() {
    if (c.operator_id && c.operator_id === userId) { toast.error("The case operator can't act as second reviewer"); return; }
    try {
      // The column is added by migration 0007; the generated types don't know it yet.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (api.from("report_revisions") as any).update({ second_reviewed_by: userId }).eq("id", r.id);
      if (error) throw error;
      await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "report.second_review", summary: `Second review recorded for revision ${r.revision}` });
      inv("report_revisions", "audit_events");
      toast.success("Second review recorded");
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  async function approve() {
    if (!decision) { toast.error("Choose a leadership decision"); return; }
    if (pendingMaterial > 0) { toast.error(`${pendingMaterial} critical/high findings still need a reviewer decision`); return; }
    if (c.operator_id && c.operator_id === userId) { toast.error("The case operator can't approve their own report"); return; }
    if (needsSecond && !secondReviewerId) { toast.error("High-risk findings need a second reviewer to record their review first"); return; }
    if (needsSecond && secondReviewerId === userId) { toast.error("The second reviewer must be a different person from the approver"); return; }
    try {
      const { error } = await api.from("report_revisions").update({ status: "approved", leadership_decision: decision, decision_rationale: rationale.trim() || null }).eq("id", r.id);
      if (error) throw error;
      for (const old of revisions.filter((x) => x.status === "approved" && x.id !== r.id)) {
        await api.from("report_revisions").update({ status: "superseded" }).eq("id", old.id);
      }
      await api.from("reviews").insert({ org_id: c.org_id, case_id: c.id, report_revision_id: r.id, decision: `approved:${decision}`, comment: rationale.trim() || null });
      // The case moves to "approved" in the database when the revision is approved.
      await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "report.signed_off", summary: `Reviewer signed off revision ${r.revision}: ${decisionLabel(decision)}` });
      inv("report_revisions", "reviews", "case", "cases", "audit_events");
      toast.success("Report approved and frozen");
    } catch (e) {
      toast.error(errMsg(e));
    }
  }
  async function exportIt(kind: "pdf" | "register") {
    try {
      await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "report.exported", summary: `Revision ${r.revision} exported (${kind === "pdf" ? "PDF" : "access register"})`, metadata: { revision_id: r.id, kind } });
      if (kind === "pdf") await exportPdf(snap, { revision: r.revision, decision: r.leadership_decision, rationale: r.decision_rationale, approvedBy: approver?.full_name || approver?.email || "Reviewer", approvedAt: r.approved_at, isDemo: c.is_demo });
      else exportAccessRegister(snap, r.revision);
      inv("audit_events");
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  return (
    <li className="space-y-3 px-4 py-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-medium">Revision {r.revision} {r.status === "approved" && <Lock className="h-3.5 w-3.5 text-success" />}</div>
          <div className="text-xs text-muted-foreground">Drafted {fmtDateTime(r.created_at)} · {snap.findings?.length ?? 0} findings · {snap.unknowns?.length ?? 0} limitations{r.approved_at && ` · approved ${fmtDateTime(r.approved_at)} by ${approver?.full_name || approver?.email || "reviewer"}`}</div>
        </div>
        <Pill t={r.status === "approved" ? "success" : r.status === "superseded" ? "neutral" : "info"}><span className="capitalize">{r.status}</span></Pill>
      </div>
      {r.status === "draft" && (
        canReview(c.org_id) ? (
          <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 md:grid-cols-[14rem_1fr_auto] md:items-end">
            <Field label="Leadership decision">
              <Select value={decision} onValueChange={setDecision}>
                <SelectTrigger aria-label="Leadership decision"><SelectValue placeholder="Choose…" /></SelectTrigger>
                <SelectContent><SelectItem value="proceed">Proceed</SelectItem><SelectItem value="conditions">Proceed with Conditions</SelectItem><SelectItem value="hold">Hold</SelectItem></SelectContent>
              </Select>
            </Field>
            <Field label="Rationale" htmlFor={`rat-${r.id}`}><Textarea id={`rat-${r.id}`} rows={1} value={rationale} onChange={(e) => setRationale(e.target.value)} /></Field>
            <Button onClick={approve}>Sign off as reviewer</Button>
            {pendingMaterial > 0 && <p className="text-xs text-sev-high md:col-span-3">{pendingMaterial} critical/high findings still await a reviewer decision.</p>}
            {needsSecond && (
              <div className="flex flex-wrap items-center gap-2 text-xs md:col-span-3">
                {secondReviewerId ? (
                  <span className="text-muted-foreground">Second review recorded by {secondReviewer?.full_name || secondReviewer?.email || "another reviewer"}.</span>
                ) : (
                  <>
                    <span className="text-muted-foreground">High-risk findings need a second reviewer, who must be different from the person signing off.</span>
                    <Button size="sm" variant="outline" onClick={recordSecondReview}>Record my second review</Button>
                  </>
                )}
              </div>
            )}
          </div>
        ) : <p className="text-xs text-muted-foreground">Awaiting reviewer sign-off. Unapproved reports can't be exported.</p>
      )}
      {r.status === "approved" && r.leadership_decision && <p className="text-sm">Decision: <strong>{decisionLabel(r.leadership_decision)}</strong>{r.decision_rationale && ` — ${r.decision_rationale}`}</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={r.status !== "approved"} onClick={() => exportIt("pdf")}><FileDown className="mr-1 h-4 w-4" />Export PDF</Button>
        <Button size="sm" variant="outline" disabled={r.status !== "approved"} onClick={() => exportIt("register")}><Table2 className="mr-1 h-4 w-4" />Access register (CSV)</Button>
      </div>
    </li>
  );
}
