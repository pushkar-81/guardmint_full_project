import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errMsg, logEvent, useAgents, useInvalidate, useRoles, type Agent, type AuditCase } from "@/lib/db";
import { Empty, ErrorState, Loading, Pill } from "@/components/app/Status";
import { Card, Confirm, Field, list } from "./common";

export function AgentsPanel({ c }: { c: AuditCase }) {
  const q = useAgents(c.id);
  const { canOperate } = useRoles();
  const inv = useInvalidate();
  const [edit, setEdit] = useState<Partial<Agent> | null>(null);
  const can = canOperate(c.org_id);

  async function remove(a: Agent) {
    const { error } = await api.from("agents").delete().eq("id", a.id);
    if (error) { toast.error(error.message); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "agent.removed", summary: `Agent removed: ${a.name}` });
    inv("agents", "audit_events");
  }

  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorState error={q.error} />;
  const agents = q.data ?? [];
  return (
    <Card title={`AI agents (${agents.length})`} actions={can && <Button size="sm" onClick={() => setEdit({})}><Plus className="mr-1 h-4 w-4" />Add agent</Button>}>
      {agents.length === 0 ? (
        <div className="p-4"><Empty title="No agents in this case yet">Add the agents whose access you're auditing.</Empty></div>
      ) : (
        <Table>
          <TableHeader><TableRow><TableHead>Agent</TableHead><TableHead>Owner</TableHead><TableHead>Identity</TableHead><TableHead>Environment</TableHead><TableHead>Sensitive actions</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {agents.map((a) => (
              <TableRow key={a.id}>
                <TableCell><div className="font-medium">{a.name}</div><div className="max-w-xs truncate text-xs text-muted-foreground">{a.purpose}</div></TableCell>
                <TableCell>{a.owner ?? <Pill t="danger">Missing</Pill>}</TableCell>
                <TableCell className="font-mono text-xs">{a.identity ?? "—"}</TableCell>
                <TableCell className="capitalize">{a.environment ?? "—"}</TableCell>
                <TableCell><div className="flex flex-wrap gap-1">{a.sensitive_actions.map((s) => <Pill key={s} t="warning">{s}</Pill>)}</div></TableCell>
                <TableCell className="text-right">
                  {can && (
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" aria-label={`Edit ${a.name}`} onClick={() => setEdit(a)}><Pencil className="h-4 w-4" /></Button>
                      <Confirm title={`Remove ${a.name}?`} description="Its access records stay but lose their agent link." onConfirm={() => remove(a)}
                        trigger={<Button size="icon" variant="ghost" aria-label={`Remove ${a.name}`}><Trash2 className="h-4 w-4" /></Button>} />
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {edit && <AgentDialog c={c} agent={edit} onClose={() => setEdit(null)} />}
    </Card>
  );
}

function AgentDialog({ c, agent, onClose }: { c: AuditCase; agent: Partial<Agent>; onClose: () => void }) {
  const inv = useInvalidate();
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const g = (k: string) => String(f.get(k) ?? "").trim();
    if (!g("name")) { toast.error("Agent name is required"); return; }
    const row = {
      name: g("name").slice(0, 120),
      description: g("description") || null,
      purpose: g("purpose") || null,
      owner: g("owner") || null,
      environment: g("environment") || null,
      identity: g("identity") || null,
      connected_tools: list(g("connected_tools")),
      intended_actions: list(g("intended_actions")).map((x) => x.toLowerCase()),
      sensitive_actions: list(g("sensitive_actions")).map((x) => x.toLowerCase()),
    };
    setBusy(true);
    try {
      if (agent.id) {
        const { error } = await api.from("agents").update(row).eq("id", agent.id);
        if (error) throw error;
      } else {
        const { error } = await api.from("agents").insert({ ...row, org_id: c.org_id, case_id: c.id });
        if (error) throw error;
        await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "agent.added", summary: `Agent added: ${row.name}` });
      }
      await inv("agents", "audit_events");
      toast.success("Agent saved");
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{agent.id ? "Edit agent" : "Add agent"}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Field label="Agent name" htmlFor="name"><Input id="name" name="name" defaultValue={agent.name ?? ""} required /></Field>
          <Field label="Owner" htmlFor="owner"><Input id="owner" name="owner" defaultValue={agent.owner ?? ""} /></Field>
          <div className="sm:col-span-2"><Field label="Business purpose" htmlFor="purpose"><Input id="purpose" name="purpose" defaultValue={agent.purpose ?? ""} /></Field></div>
          <div className="sm:col-span-2"><Field label="Description" htmlFor="description"><Textarea id="description" name="description" rows={2} defaultValue={agent.description ?? ""} /></Field></div>
          <Field label="Environment" htmlFor="environment"><Input id="environment" name="environment" defaultValue={agent.environment ?? ""} placeholder="staging, production" /></Field>
          <Field label="Identity / service account" htmlFor="identity"><Input id="identity" name="identity" defaultValue={agent.identity ?? ""} /></Field>
          <div className="sm:col-span-2"><Field label="Connected tools" htmlFor="connected_tools" hint="Comma separated"><Input id="connected_tools" name="connected_tools" defaultValue={(agent.connected_tools ?? []).join(", ")} /></Field></div>
          <Field label="Intended actions" htmlFor="intended_actions" hint="Comma separated"><Input id="intended_actions" name="intended_actions" defaultValue={(agent.intended_actions ?? []).join(", ")} /></Field>
          <Field label="Sensitive actions" htmlFor="sensitive_actions" hint="Comma separated"><Input id="sensitive_actions" name="sensitive_actions" defaultValue={(agent.sensitive_actions ?? []).join(", ")} /></Field>
          <DialogFooter className="sm:col-span-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={busy}>Save agent</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
