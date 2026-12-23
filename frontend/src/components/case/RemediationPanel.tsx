import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errMsg, logEvent, useFindings, useInvalidate, useRemediation, useRoles, type AuditCase, type Remediation } from "@/lib/db";
import { Empty, Loading, Pill } from "@/components/app/Status";
import { Card, Field, fmtDate } from "./common";
import type { Database } from "@/integrations/api/types";

type RS = Database["public"]["Enums"]["remediation_status"];
const LABEL: Record<RS, string> = { open: "Open", customer_working: "Customer working", evidence_submitted: "Evidence submitted", recheck_required: "Recheck required", verified_closed: "Verified closed" };

export function RemediationPanel({ c }: { c: AuditCase }) {
  const q = useRemediation(c.id);
  const findings = useFindings(c.id).data ?? [];
  const { canOperate, canReview } = useRoles();
  const [edit, setEdit] = useState<Remediation | null>(null);
  if (q.isLoading) return <Loading />;
  const rows = q.data ?? [];
  return (
    <Card title="Remediation tracking">
      <p className="border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground">Audit only: GuardMint records customer-owned fixes and rechecks them against evidence. It never executes changes. A customer saying it's fixed doesn't close an item.</p>
      {rows.length === 0 ? <div className="p-4"><Empty title="Nothing tracked yet">Confirmed findings can be added from the finding detail.</Empty></div> : (
        <Table>
          <TableHeader><TableRow><TableHead>Finding</TableHead><TableHead>Owner</TableHead><TableHead>Corrective action</TableHead><TableHead>Target</TableHead><TableHead>Customer status</TableHead><TableHead>Status</TableHead><TableHead>Recheck</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="max-w-52 font-medium">{findings.find((f) => f.id === r.finding_id)?.title}</TableCell>
                <TableCell>{r.owner ?? "—"}</TableCell>
                <TableCell className="max-w-60 text-xs">{r.corrective_action}</TableCell>
                <TableCell className="text-xs">{fmtDate(r.target_date)}</TableCell>
                <TableCell className="text-xs">{r.customer_status ?? "—"}</TableCell>
                <TableCell><Pill t={r.status === "verified_closed" ? "success" : r.status === "recheck_required" ? "warning" : "info"}>{LABEL[r.status]}</Pill></TableCell>
                <TableCell className="text-xs">{r.reviewer_decision ?? "—"}<div className="text-muted-foreground">{fmtDate(r.recheck_date)}</div></TableCell>
                <TableCell>{(canOperate(c.org_id) || canReview(c.org_id)) && <Button size="sm" variant="outline" onClick={() => setEdit(r)}>Update</Button>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {edit && <RemDialog c={c} r={edit} onClose={() => setEdit(null)} reviewer={canReview(c.org_id)} />}
    </Card>
  );
}

function RemDialog({ c, r, onClose, reviewer }: { c: AuditCase; r: Remediation; onClose: () => void; reviewer: boolean }) {
  const inv = useInvalidate();
  const [s, setS] = useState({ owner: r.owner ?? "", corrective_action: r.corrective_action ?? "", target_date: r.target_date ?? "", customer_status: r.customer_status ?? "", status: r.status, recheck_evidence: r.recheck_evidence ?? "", reviewer_decision: r.reviewer_decision ?? "", recheck_date: r.recheck_date ?? "" });
  async function save() {
    try {
      const { error } = await api.from("remediation_items").update({ ...s, target_date: s.target_date || null, recheck_date: s.recheck_date || null, owner: s.owner || null }).eq("id", r.id);
      if (error) throw error;
      await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "remediation.updated", summary: `Remediation status: ${LABEL[s.status]}` });
      await inv("remediation_items", "audit_events");
      onClose();
    } catch (e) {
      toast.error(errMsg(e));
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Update remediation</DialogTitle></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer-assigned owner" htmlFor="o"><Input id="o" value={s.owner} onChange={(e) => setS({ ...s, owner: e.target.value })} /></Field>
          <Field label="Target date" htmlFor="t"><Input id="t" type="date" value={s.target_date} onChange={(e) => setS({ ...s, target_date: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Proposed corrective action" htmlFor="ca"><Textarea id="ca" rows={2} value={s.corrective_action} onChange={(e) => setS({ ...s, corrective_action: e.target.value })} /></Field></div>
          <Field label="Customer-reported status" htmlFor="cs"><Input id="cs" value={s.customer_status} onChange={(e) => setS({ ...s, customer_status: e.target.value })} /></Field>
          <Field label="Status">
            <Select value={s.status} onValueChange={(v) => setS({ ...s, status: v as RS })}>
              <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
              <SelectContent>{(Object.keys(LABEL) as RS[]).filter((k) => k !== "verified_closed" || reviewer).map((k) => <SelectItem key={k} value={k}>{LABEL[k]}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <div className="sm:col-span-2"><Field label="Evidence submitted for recheck" htmlFor="re" hint="Required before a reviewer can verify and close."><Textarea id="re" rows={2} value={s.recheck_evidence} onChange={(e) => setS({ ...s, recheck_evidence: e.target.value })} /></Field></div>
          {reviewer && <>
            <Field label="Reviewer decision" htmlFor="rd"><Input id="rd" value={s.reviewer_decision} onChange={(e) => setS({ ...s, reviewer_decision: e.target.value })} /></Field>
            <Field label="Recheck date" htmlFor="rc"><Input id="rc" type="date" value={s.recheck_date} onChange={(e) => setS({ ...s, recheck_date: e.target.value })} /></Field>
          </>}
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
