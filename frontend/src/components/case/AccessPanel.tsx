import { useMemo, useState } from "react";
import { Bot, KeyRound, Server } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAccess, useAgents, useApprovals, useEvidence, type AuditCase } from "@/lib/db";
import { Empty, Loading, Pill, VerificationBadge } from "@/components/app/Status";
import { Card, Pager, usePaged } from "./common";
import { cn } from "@/lib/utils";

const statusColor: Record<string, string> = {
  verified: "border-success/40 bg-success/10",
  reported: "border-info/40 bg-info/10",
  unknown: "border-warning/50 bg-warning/15",
  na: "border-border bg-muted",
};

export function AccessPanel({ c }: { c: AuditCase }) {
  const q = useAccess(c.id);
  const agents = useAgents(c.id).data ?? [];
  const approvals = useApprovals(c.id).data ?? [];
  const evidence = useEvidence(c.id).data ?? [];
  const [f, setF] = useState({ agent: "all", system: "all", env: "all", status: "all", approval: "all", text: "" });
  const all = q.data ?? [];
  const agentName = (id: string | null) => agents.find((a) => a.id === id)?.name ?? "Unlinked";
  const approvalOf = (id: string) => approvals.find((a) => a.access_record_id === id);
  const rows = useMemo(
    () =>
      all.filter((r) => {
        const ap = approvalOf(r.id);
        return (
          (f.agent === "all" || r.agent_id === f.agent) &&
          (f.system === "all" || r.system_name === f.system) &&
          (f.env === "all" || r.environment === f.env) &&
          (f.status === "all" || r.effective_status === f.status) &&
          (f.approval === "all" || (f.approval === "required" ? r.approval_required || r.is_sensitive : (ap?.result ?? "none") === f.approval)) &&
          `${r.identity} ${r.resource} ${r.action}`.toLowerCase().includes(f.text.toLowerCase())
        );
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, f, approvals],
  );
  const pg = usePaged(rows, 10);
  if (q.isLoading) return <Loading />;
  const systems = [...new Set(all.map((r) => r.system_name))];
  const envs = [...new Set(all.map((r) => r.environment))];

  // Map: agent → identity → system → resource/action
  const tree = agents.map((a) => {
    const recs = all.filter((r) => r.agent_id === a.id);
    const ids = [...new Set(recs.map((r) => r.identity))];
    return { a, ids: ids.map((id) => ({ id, systems: [...new Set(recs.filter((r) => r.identity === id).map((r) => r.system_name))].map((s) => ({ s, recs: recs.filter((r) => r.identity === id && r.system_name === s) })) })) };
  });

  const sel = (k: keyof typeof f, label: string, opts: [string, string][]) => (
    <Select value={f[k]} onValueChange={(v) => setF({ ...f, [k]: v })}>
      <SelectTrigger className="h-9 w-40" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="all">All {label.toLowerCase()}</SelectItem>{opts.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
    </Select>
  );

  return (
    <div className="space-y-6">
      <Card title="Access map">
        <div className="flex flex-wrap gap-3 border-b px-4 py-2 text-[11px] text-muted-foreground">
          Agent → Identity → Connector → Role → Resource → Action → Approval → Evidence
          <span className="ml-auto flex gap-2">{["verified", "reported", "unknown"].map((s) => <span key={s} className={cn("rounded border px-1.5", statusColor[s])}>{s}</span>)}</span>
        </div>
        {tree.length === 0 ? <div className="p-4"><Empty title="No agents to map yet" /></div> : (
          <div className="space-y-6 overflow-x-auto p-4">
            {tree.map(({ a, ids }) => (
              <div key={a.id} className="grid min-w-[760px] grid-cols-[180px_200px_minmax(0,1fr)] gap-4">
                <div className="self-start rounded-lg border bg-navy p-3 text-navy-foreground"><Bot className="mb-1 h-4 w-4 text-primary" /><div className="text-sm font-semibold">{a.name}</div><div className="text-[11px] text-navy-muted">{a.owner ?? "No owner"}</div></div>
                <div className="space-y-3">
                  {ids.length === 0 && <div className="text-xs text-muted-foreground">No access records</div>}
                  {ids.map((i) => <div key={i.id} className="rounded-lg border bg-background p-3"><KeyRound className="mb-1 h-4 w-4 text-info" /><div className="truncate font-mono text-xs">{i.id}</div></div>)}
                </div>
                <div className="space-y-3">
                  {ids.flatMap((i) => i.systems).map(({ s, recs }) => (
                    <div key={s} className="rounded-lg border p-3">
                      <div className="mb-2 flex items-center gap-2 text-sm font-medium"><Server className="h-4 w-4 text-muted-foreground" />{s}<span className="text-xs font-normal text-muted-foreground">· {recs[0]?.account_role}</span></div>
                      <div className="flex flex-wrap gap-2">
                        {recs.map((r) => {
                          const ap = approvalOf(r.id);
                          return (
                            <div key={r.id} className={cn("rounded-md border px-2 py-1 text-xs", statusColor[r.effective_status])} title={r.grant_path ?? ""}>
                              <span className="text-muted-foreground">{r.resource}</span> · <span className="font-mono">{r.action}</span>
                              <span className="ml-1 text-[10px] uppercase text-muted-foreground">{r.environment}</span>
                              {(r.is_sensitive || r.approval_required) && <span className="ml-1 text-[10px] font-semibold text-sev-high">approval: {ap?.result ?? "none"}</span>}
                              {r.conflict && <span className="ml-1 text-[10px] font-semibold text-destructive">disputed</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Access register">
        <div className="flex flex-wrap gap-2 border-b p-3">
          <Input placeholder="Identity, resource or action…" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} className="h-9 w-56" />
          {sel("agent", "Agents", agents.map((a) => [a.id, a.name]))}
          {sel("system", "Systems", systems.map((s) => [s, s]))}
          {sel("env", "Environments", envs.map((s) => [s, s]))}
          {sel("status", "Evidence status", [["verified", "Verified"], ["reported", "Reported"], ["unknown", "Unknown"], ["na", "N/A"]])}
          {sel("approval", "Approvals", [["required", "Approval required"], ["verified", "Approval verified"], ["unknown", "Approval unknown"], ["none", "No approval control"]])}
        </div>
        {rows.length === 0 ? <div className="p-4"><Empty title="No matching access records" /></div> : (
          <>
            <Table>
              <TableHeader><TableRow><TableHead>Agent / identity</TableHead><TableHead>System · role</TableHead><TableHead>Resource · action</TableHead><TableHead>Purpose vs configured</TableHead><TableHead>Declared · Configured</TableHead><TableHead>Effective</TableHead><TableHead>Observed</TableHead><TableHead>Grant path</TableHead><TableHead>Approval</TableHead><TableHead>Evidence</TableHead></TableRow></TableHeader>
              <TableBody>
                {pg.slice.map((r) => {
                  const ap = approvalOf(r.id);
                  const ev = evidence.find((e) => e.id === r.evidence_id);
                  return (
                    <TableRow key={r.id}>
                      <TableCell><div className="font-medium">{agentName(r.agent_id)}</div><div className="font-mono text-[11px] text-muted-foreground">{r.identity}</div></TableCell>
                      <TableCell>{r.system_name}<div className="text-[11px] text-muted-foreground">{r.account_role}</div></TableCell>
                      <TableCell>{r.resource}<div className="font-mono text-[11px]">{r.action}</div><span className="text-[10px] uppercase text-muted-foreground">{r.environment}</span></TableCell>
                      <TableCell className="text-xs">{r.intended_purpose ?? <span className="text-sev-high">No declared purpose</span>}<div className="font-mono text-[11px] text-muted-foreground">{r.configured_permission}</div></TableCell>
                      <TableCell className="text-xs">{r.declared ? "Yes" : "No"} · {r.configured ? "Yes" : "No"}</TableCell>
                      <TableCell><VerificationBadge v={r.effective_status} />{r.conflict && <div className="mt-1"><Pill t="danger">Conflict</Pill></div>}{r.import_status === "review" && <div className="mt-1"><Pill t="warning">Needs review</Pill></div>}</TableCell>
                      <TableCell className="max-w-40 text-xs">{r.observed_activity ?? "None observed"}</TableCell>
                      <TableCell className="max-w-44 text-xs">{r.grant_path ?? "—"}</TableCell>
                      <TableCell>{r.is_sensitive || r.approval_required ? <VerificationBadge v={ap?.result ?? "unknown"} /> : <span className="text-xs text-muted-foreground">Not required</span>}</TableCell>
                      <TableCell className="max-w-40 truncate text-xs">{ev?.title ?? "Missing"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <Pager {...pg} />
          </>
        )}
      </Card>
    </div>
  );
}
