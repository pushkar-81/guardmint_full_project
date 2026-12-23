import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Trash2, Upload, FileDown } from "lucide-react";
import Papa from "papaparse";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errMsg, logEvent, useAccess, useAgents, useEvidence, useInvalidate, useRoles, type AuditCase, type Evidence } from "@/lib/db";
import { processRows, sha256Hex, TEMPLATE_CSV, type ImportResult } from "@/lib/importer";
import { Empty, ErrorState, Loading, Pill } from "@/components/app/Status";
import { Card, Confirm, Field, fmtDateTime, Pager, usePaged } from "./common";

const TYPES = ["permission_export", "activity_log", "policy_document", "identity_inventory", "configuration", "attestation", "screenshot"];
const ACCEPT = ".csv,.json,.pdf,.png,.jpg,.jpeg";

export function EvidencePanel({ c }: { c: AuditCase }) {
  const q = useEvidence(c.id);
  const { canOperate, canReview } = useRoles();
  const inv = useInvalidate();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const rows = useMemo(
    () => (q.data ?? []).filter((e) => (status === "all" || e.processing_status === status) && `${e.title} ${e.source_system} ${e.evidence_type}`.toLowerCase().includes(search.toLowerCase())),
    [q.data, search, status],
  );
  const pg = usePaged(rows, 8);

  async function download(e: Evidence) {
    if (!e.storage_path) { toast.info("Synthetic record — no file stored"); return; }
    const { data, error } = await api.storage.from("evidence").createSignedUrl(e.storage_path, 10);
    if (error || !data) { toast.error("Couldn't open file"); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "evidence.accessed", summary: `Evidence accessed: ${e.title}`, metadata: { evidence_id: e.id } });
    window.open(data.signedUrl, "_blank", "noopener");
  }
  async function setReview(id: string, status: string) {
    const { error } = await api.from("evidence").update({ processing_status: status }).eq("id", id);
    if (error) { toast.error(errMsg(error)); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "evidence.reviewed", summary: `Evidence marked ${status}`, metadata: { evidence_id: id } });
    inv("evidence", "audit_events");
  }
  async function remove(e: Evidence) {
    if (e.storage_path) await api.storage.from("evidence").remove([e.storage_path]);
    const { error } = await api.from("evidence").delete().eq("id", e.id);
    if (error) { toast.error(error.message); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "evidence.deleted", summary: `Evidence deleted: ${e.title}`, metadata: { evidence_id: e.id, file_hash: e.file_hash } });
    inv("evidence", "audit_events");
  }

  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorState error={q.error} />;
  return (
    <Card
      title="Evidence"
      actions={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => {
            const url = URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: "text/csv" }));
            const a = document.createElement("a"); a.href = url; a.download = "guardmint_access_template.csv"; a.click(); URL.revokeObjectURL(url);
          }}><FileDown className="mr-1 h-4 w-4" />Import template</Button>
          {canOperate(c.org_id) && <Button size="sm" onClick={() => setOpen(true)}><Upload className="mr-1 h-4 w-4" />Upload evidence</Button>}
        </div>
      }
    >
      <div className="flex flex-wrap gap-2 border-b p-3">
        <Input placeholder="Search evidence…" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 max-w-xs" />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 w-44" aria-label="Processing status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem><SelectItem value="accepted">Accepted</SelectItem><SelectItem value="review_needed">Review needed</SelectItem><SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {rows.length === 0 ? <div className="p-4"><Empty title="No evidence yet">Upload CSV, JSON, PDF or images, or connect a system.</Empty></div> : (
        <>
          <Table>
            <TableHeader><TableRow><TableHead>Evidence</TableHead><TableHead>Source</TableHead><TableHead>Method</TableHead><TableHead>Collected</TableHead><TableHead>Window</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {pg.slice.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <div className="font-medium">{e.title}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{e.file_name} · {e.file_hash?.slice(0, 20)}</div>
                    <div className="mt-1 flex gap-1">{e.is_synthetic && <Pill t="warning">Synthetic</Pill>}<Pill>{e.evidence_type.replace("_", " ")}</Pill>{e.authority === "attestation" && <Pill t="info">Owner attestation</Pill>}</div>
                  </TableCell>
                  <TableCell>{e.source_system}</TableCell>
                  <TableCell className="capitalize">{e.collection_method === "api" ? "API" : "Manual"}</TableCell>
                  <TableCell className="text-xs">{fmtDateTime(e.collected_at)}</TableCell>
                  <TableCell className="text-xs">{e.window_start ?? "—"} → {e.window_end ?? "—"}</TableCell>
                  <TableCell><Pill t={e.processing_status === "accepted" ? "success" : e.processing_status === "rejected" ? "danger" : "warning"}>{e.processing_status.replace("_", " ")}</Pill></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" aria-label={`Open ${e.title}`} onClick={() => download(e)}><Download className="h-4 w-4" /></Button>
                      {canReview(c.org_id) && e.processing_status !== "accepted" && <Button size="sm" variant="outline" onClick={() => setReview(e.id, "accepted")}>Accept</Button>}
                      {canOperate(c.org_id) && <Confirm title="Delete this evidence?" description="The file is removed from storage and the deletion is logged. Linked access records keep their data." onConfirm={() => remove(e)}
                        trigger={<Button size="icon" variant="ghost" aria-label={`Delete ${e.title}`}><Trash2 className="h-4 w-4" /></Button>} />}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager {...pg} />
        </>
      )}
      {open && <UploadDialog c={c} onClose={() => setOpen(false)} />}
    </Card>
  );
}

function UploadDialog({ c, onClose }: { c: AuditCase; onClose: () => void }) {
  const inv = useInvalidate();
  const existing = useAccess(c.id).data ?? [];
  const priorEvidence = useEvidence(c.id).data ?? [];
  const agents = useAgents(c.id).data ?? [];
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState({ title: "", source: "", type: "permission_export", start: c.period_start ?? "", end: c.period_end ?? "", authority: "authoritative" });
  const [results, setResults] = useState<ImportResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const structured = !!file && /\.(csv|json)$/i.test(file.name);

  async function validate() {
    if (!file) { toast.error("Choose a file"); return; }
    if (!structured) return setResults([]);
    const text = await file.text();
    let raw: Record<string, unknown>[] = [];
    try {
      if (/\.json$/i.test(file.name)) {
        const j: unknown = JSON.parse(text);
        raw = (Array.isArray(j) ? j : []) as Record<string, unknown>[];
      } else {
        raw = Papa.parse<Record<string, unknown>>(text, { header: true, skipEmptyLines: true }).data;
      }
    } catch {
      { toast.error("File couldn't be parsed. Check it matches the template."); return; }
    }
    if (raw.length === 0) { toast.error("No rows found"); return; }
    setResults(processRows(raw.slice(0, 2000), existing));
  }

  async function accept() {
    if (!file || !results) return;
    if (!meta.title.trim() || !meta.source.trim()) { toast.error("Title and source system are required"); return; }
    setBusy(true);
    try {
      const buf = await file.arrayBuffer();
      const hash = await sha256Hex(buf);
      if (priorEvidence.some((e) => e.file_hash === hash)) throw new Error("This exact file was already imported for this case.");
      const path = `${c.org_id}/${c.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const up = await api.storage.from("evidence").upload(path, file, { contentType: file.type || "application/octet-stream" });
      if (up.error) throw up.error;
      const kept = results.filter((r) => r.status !== "rejected");
      const review = results.some((r) => r.status === "review");
      const { data: ev, error } = await api.from("evidence").insert({
        org_id: c.org_id, case_id: c.id, title: meta.title.trim(), source_system: meta.source.trim(), collection_method: "manual", evidence_type: meta.type,
        window_start: meta.start || null, window_end: meta.end || null, file_name: file.name, file_hash: hash, storage_path: path,
        redaction_status: "not_required", processing_status: review ? "review_needed" : "accepted", record_count: structured ? kept.length : 1, authority: meta.authority,
        uploaded_by: (await api.auth.getUser()).data.user?.id ?? null,
      }).select().single();
      if (error) throw error;
      if (kept.length) {
        const byName = new Map(agents.map((a) => [a.name.toLowerCase(), a.id]));
        const ins = await api.from("access_records").insert(kept.map((r) => ({
          org_id: c.org_id, case_id: c.id, evidence_id: ev.id, agent_id: r.row?.agent ? byName.get(r.row.agent.toLowerCase()) ?? null : null,
          identity: r.row!.identity, system_name: r.row!.system_name, account_role: r.row!.account_role, resource: r.row!.resource, action: r.row!.action,
          environment: r.row!.environment, intended_purpose: r.row!.intended_purpose, configured_permission: r.row!.configured_permission,
          declared: !!r.row!.intended_purpose, configured: !!r.row!.configured_permission, effective_status: r.row!.effective_status,
          observed_activity: r.row!.observed_activity, grant_path: r.row!.grant_path, approval_required: r.row!.approval_required,
          is_sensitive: r.row!.is_sensitive, conflict: r.conflict, import_status: r.status,
        })));
        if (ins.error) throw ins.error;
      }
      await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "evidence.uploaded", summary: `Evidence uploaded: ${meta.title.trim()}`,
        metadata: { evidence_id: ev.id, file_hash: hash, accepted: results.filter((r) => r.status === "accepted").length, review: results.filter((r) => r.status === "review").length, rejected: results.filter((r) => r.status === "rejected").length } });
      await inv("evidence", "access_records", "audit_events");
      toast.success("Evidence stored");
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  const counts = results ? { accepted: results.filter((r) => r.status === "accepted").length, review: results.filter((r) => r.status === "review").length, rejected: results.filter((r) => r.status === "rejected").length } : null;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle>Upload evidence</DialogTitle></DialogHeader>
        <ol className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
          {["Upload", "Validate", "Normalise", "Identify conflicts", "Review", "Accept"].map((s, i) => (
            <li key={s} className={`rounded-full border px-2 py-0.5 ${(results ? 5 : file ? 1 : 0) >= i ? "border-primary/40 bg-accent text-accent-foreground" : ""}`}>{i + 1}. {s}</li>
          ))}
        </ol>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="File" htmlFor="file" hint="CSV, JSON, PDF, PNG or JPG. Files are stored privately and never executed."><Input id="file" type="file" accept={ACCEPT} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResults(null); }} /></Field></div>
          <Field label="Title" htmlFor="title"><Input id="title" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} /></Field>
          <Field label="Source system" htmlFor="source"><Input id="source" value={meta.source} onChange={(e) => setMeta({ ...meta, source: e.target.value })} /></Field>
          <Field label="Evidence type">
            <Select value={meta.type} onValueChange={(v) => setMeta({ ...meta, type: v })}><SelectTrigger aria-label="Evidence type"><SelectValue /></SelectTrigger><SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t}>{t.replace("_", " ")}</SelectItem>)}</SelectContent></Select>
          </Field>
          <Field label="Authority">
            <Select value={meta.authority} onValueChange={(v) => setMeta({ ...meta, authority: v })}><SelectTrigger aria-label="Authority"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="authoritative">Authoritative system export</SelectItem><SelectItem value="attestation">Owner attestation</SelectItem></SelectContent></Select>
          </Field>
          <Field label="Window start" htmlFor="ws"><Input id="ws" type="date" value={meta.start} onChange={(e) => setMeta({ ...meta, start: e.target.value })} /></Field>
          <Field label="Window end" htmlFor="we"><Input id="we" type="date" value={meta.end} onChange={(e) => setMeta({ ...meta, end: e.target.value })} /></Field>
        </div>
        {counts && structured && (
          <div className="rounded-lg border">
            <div className="flex gap-3 border-b px-3 py-2 text-xs"><Pill t="success">{counts.accepted} accepted</Pill><Pill t="warning">{counts.review} review needed</Pill><Pill t="danger">{counts.rejected} rejected</Pill></div>
            <div className="max-h-56 overflow-auto text-xs">
              {results!.map((r) => (
                <div key={r.index} className="grid grid-cols-[3rem_6rem_minmax(0,1fr)] gap-2 border-b px-3 py-1.5 last:border-0">
                  <span className="text-muted-foreground">#{r.index + 1}</span>
                  <span className="capitalize">{r.status}</span>
                  <span className="truncate">{r.row ? `${r.row.identity} · ${r.row.system_name} · ${r.row.action} (${r.row.effective_status})` : ""} {r.issues.join("; ")}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {counts && !structured && <p className="text-sm text-muted-foreground">Document evidence: stored with hash and metadata; no rows to import.</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          {!results ? <Button onClick={validate} disabled={!file}>Validate</Button> : <Button onClick={accept} disabled={busy}>{busy ? "Storing…" : "Accept and store"}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
