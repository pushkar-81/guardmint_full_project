import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errMsg, logEvent, useAccess, useApprovals, useEvidence, useInvalidate, useRoles, type ApprovalControl, type AuditCase } from "@/lib/db";
import { Empty, Loading, VerificationBadge } from "@/components/app/Status";
import { Card, Field } from "./common";
import type { Database } from "@/integrations/api/types";

type Ver = Database["public"]["Enums"]["verification_status"];
const QS = [
  ["independent", "Are requester and approver independent?"],
  ["downstream_enforced", "Is approval enforced by the downstream system?"],
  ["covers_exact", "Does approval cover the exact action and resource?"],
  ["audit_record", "Is there an attributable audit record?"],
  ["bypass_possible", "Can the approval be bypassed through another route?"],
] as const;
type QKey = (typeof QS)[number][0];
const tri = (v: boolean | null) => (v === null ? "Unknown" : v ? "Yes" : "No");

export function ApprovalsPanel({ c }: { c: AuditCase }) {
  const q = useApprovals(c.id);
  const access = useAccess(c.id).data ?? [];
  const { canOperate } = useRoles();
  const [edit, setEdit] = useState<Partial<ApprovalControl> | null>(null);
  if (q.isLoading) return <Loading />;
  const rows = q.data ?? [];
  return (
    <Card title="Approval verification" actions={canOperate(c.org_id) && <Button size="sm" onClick={() => setEdit({})}><Plus className="mr-1 h-4 w-4" />Add approval check</Button>}>
      <p className="border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground">A checkbox in an AI prompt or user interface is not proof of downstream approval. Without evidence, the result stays Unknown.</p>
      {rows.length === 0 ? <div className="p-4"><Empty title="No approval checks yet" /></div> : (
        <div className="grid gap-4 p-4 lg:grid-cols-2">
          {rows.map((a) => {
            const rec = access.find((r) => r.id === a.access_record_id);
            return (
              <div key={a.id} className="rounded-lg border p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><div className="font-mono text-sm font-semibold">{a.action}</div><div className="text-xs text-muted-foreground">{rec ? `${rec.system_name} · ${rec.resource} · ${rec.environment}` : "Unlinked"}</div></div>
                  <VerificationBadge v={a.result} />
                </div>
                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Who requested?</dt><dd>{a.requester ?? "Unknown"}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Who approved?</dt><dd>{a.approver ?? "Unknown"}</dd></div>
                  {QS.map(([k, l]) => <div key={k} className="flex justify-between gap-2"><dt className="text-muted-foreground">{l}</dt><dd className="font-medium">{tri(a[k])}</dd></div>)}
                </dl>
                {a.notes && <p className="mt-3 rounded bg-muted/50 p-2 text-xs">{a.notes}</p>}
                {canOperate(c.org_id) && <Button size="sm" variant="outline" className="mt-3" onClick={() => setEdit(a)}>Update assessment</Button>}
              </div>
            );
          })}
        </div>
      )}
      {edit && <ApprovalDialog c={c} a={edit} onClose={() => setEdit(null)} />}
    </Card>
  );
}

function ApprovalDialog({ c, a, onClose }: { c: AuditCase; a: Partial<ApprovalControl>; onClose: () => void }) {
  const inv = useInvalidate();
  const access = (useAccess(c.id).data ?? []).filter((r) => r.is_sensitive || r.approval_required);
  const evidence = useEvidence(c.id).data ?? [];
  const [s, setS] = useState({
    access_record_id: a.access_record_id ?? "", evidence_id: a.evidence_id ?? "", requester: a.requester ?? "", approver: a.approver ?? "", notes: a.notes ?? "",
    result: (a.result ?? "unknown") as Ver,
    independent: a.independent ?? null, downstream_enforced: a.downstream_enforced ?? null, covers_exact: a.covers_exact ?? null, audit_record: a.audit_record ?? null, bypass_possible: a.bypass_possible ?? null,
  });
  async function save() {
    const rec = access.find((r) => r.id === s.access_record_id);
    if (!rec && !a.id) { toast.error("Choose the sensitive action being checked"); return; }
    if (s.result === "verified" && (!s.evidence_id || s.downstream_enforced !== true || s.independent !== true || s.bypass_possible !== false)) {
      { toast.error("Verified needs linked evidence, independent approval, downstream enforcement and no bypass."); return; }
    }
    const row = {
      access_record_id: s.access_record_id || null, evidence_id: s.evidence_id || null, requester: s.requester || null, approver: s.approver || null, notes: s.notes || null,
      result: s.result, independent: s.independent, downstream_enforced: s.downstream_enforced, covers_exact: s.covers_exact, audit_record: s.audit_record, bypass_possible: s.bypass_possible,
      action: rec?.action ?? a.action ?? "action",
    };
    try {
      const res = a.id ? await api.from("approval_controls").update(row).eq("id", a.id) : await api.from("approval_controls").insert({ ...row, org_id: c.org_id, case_id: c.id });
      if (res.error) throw res.error;
      await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "approval.assessed", summary: `Approval check for "${row.action}" set to ${s.result}` });
      await inv("approval_controls", "audit_events");
      onClose();
    } catch (e) {
      toast.error(errMsg(e));
    }
  }
  const triSel = (k: QKey) => (
    <Select value={s[k] === null ? "u" : s[k] ? "y" : "n"} onValueChange={(v) => setS({ ...s, [k]: v === "u" ? null : v === "y" })}>
      <SelectTrigger className="h-9 w-28"><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="u">Unknown</SelectItem><SelectItem value="y">Yes</SelectItem><SelectItem value="n">No</SelectItem></SelectContent>
    </Select>
  );
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Approval assessment</DialogTitle></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sensitive action">
            <Select value={s.access_record_id} onValueChange={(v) => setS({ ...s, access_record_id: v })}>
              <SelectTrigger aria-label="Sensitive action"><SelectValue placeholder="Choose…" /></SelectTrigger>
              <SelectContent>{access.map((r) => <SelectItem key={r.id} value={r.id}>{r.action} · {r.system_name} ({r.environment})</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Supporting evidence">
            <Select value={s.evidence_id} onValueChange={(v) => setS({ ...s, evidence_id: v })}>
              <SelectTrigger aria-label="Supporting evidence"><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>{evidence.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Requester" htmlFor="req"><Input id="req" value={s.requester} onChange={(e) => setS({ ...s, requester: e.target.value })} /></Field>
          <Field label="Approver" htmlFor="appr"><Input id="appr" value={s.approver} onChange={(e) => setS({ ...s, approver: e.target.value })} /></Field>
        </div>
        <div className="space-y-2 rounded-lg border p-3">
          {QS.map(([k, l]) => <div key={k} className="flex items-center justify-between gap-3 text-sm"><span>{l}</span>{triSel(k)}</div>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
          <Field label="Result">
            <Select value={s.result} onValueChange={(v) => setS({ ...s, result: v as Ver })}>
              <SelectTrigger aria-label="Result"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="verified">Verified</SelectItem><SelectItem value="reported">Reported</SelectItem><SelectItem value="unknown">Unknown</SelectItem><SelectItem value="na">Not applicable</SelectItem></SelectContent>
            </Select>
          </Field>
          <Field label="Notes / reasoning" htmlFor="notes"><Textarea id="notes" rows={2} value={s.notes} onChange={(e) => setS({ ...s, notes: e.target.value })} /></Field>
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save assessment</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
