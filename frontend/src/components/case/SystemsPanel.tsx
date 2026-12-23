import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { logEvent, useInvalidate, useRoles, useSystems, type AuditCase } from "@/lib/db";
import { CONNECTORS, AVAILABILITY_LABEL, connectorByKey } from "@/lib/catalog";
import { Empty, Loading, Pill } from "@/components/app/Status";
import { Card, Confirm } from "./common";

export function SystemsPanel({ c }: { c: AuditCase }) {
  const q = useSystems(c.id);
  const { canOperate } = useRoles();
  const inv = useInvalidate();
  const can = canOperate(c.org_id);
  const [key, setKey] = useState("");
  const [custom, setCustom] = useState("");
  const [resources, setResources] = useState("");

  async function add() {
    const conn = connectorByKey(key);
    const name = conn?.name ?? custom.trim();
    if (!name) { toast.error("Choose a system or enter a custom name"); return; }
    const { error } = await api.from("systems").insert({
      org_id: c.org_id, case_id: c.id, connector_key: conn?.key ?? null, name, category: conn?.category ?? "Custom", resources_included: resources.trim() || null,
    });
    if (error) { toast.error(error.message); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "system.added", summary: `System added to scope: ${name}` });
    setKey(""); setCustom(""); setResources("");
    inv("systems", "audit_events");
  }
  async function remove(id: string, name: string) {
    const { error } = await api.from("systems").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    await logEvent({ org_id: c.org_id, case_id: c.id, event_type: "system.removed", summary: `System removed: ${name}` });
    inv("systems", "audit_events");
  }

  if (q.isLoading) return <Loading />;
  const systems = q.data ?? [];
  return (
    <Card title={`Connected systems (${systems.length})`}>
      {can && (
        <div className="grid gap-2 border-b p-4 md:grid-cols-[1fr_1fr_1.4fr_auto]">
          <Select value={key} onValueChange={setKey}>
            <SelectTrigger aria-label="Catalogue system"><SelectValue placeholder="From catalogue…" /></SelectTrigger>
            <SelectContent>{CONNECTORS.map((x) => <SelectItem key={x.key} value={x.key}>{x.name}</SelectItem>)}</SelectContent>
          </Select>
          <Input placeholder="…or custom system name" value={custom} onChange={(e) => { setCustom(e.target.value); setKey(""); }} />
          <Input placeholder="Resources included (e.g. Tickets, Users)" value={resources} onChange={(e) => setResources(e.target.value)} />
          <Button onClick={add}><Plus className="mr-1 h-4 w-4" />Add</Button>
        </div>
      )}
      {systems.length === 0 ? <div className="p-4"><Empty title="No systems in scope" /></div> : (
        <ul className="divide-y">
          {systems.map((s) => {
            const conn = connectorByKey(s.connector_key);
            return (
              <li key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-md border bg-background font-mono text-xs font-semibold">{conn?.initials ?? s.name.slice(0, 2).toUpperCase()}</span>
                <div className="min-w-0">
                  <div className="font-medium">{s.name} <span className="text-xs font-normal text-muted-foreground">· {s.category}</span></div>
                  <div className="truncate text-xs text-muted-foreground">{s.resources_included ?? "All resources"}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Pill t={conn?.availability === "demo" ? "primary" : "neutral"}>{conn ? AVAILABILITY_LABEL[conn.availability] : "Manual evidence"}</Pill>
                  {can && <Confirm title={`Remove ${s.name} from scope?`} description="Evidence already collected stays in the case." onConfirm={() => remove(s.id, s.name)}
                    trigger={<Button size="icon" variant="ghost" aria-label={`Remove ${s.name}`}><Trash2 className="h-4 w-4" /></Button>} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
