import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCases, useEvents, useProfiles } from "@/lib/db";
import { Empty, Loading, Pill } from "@/components/app/Status";
import { Card, fmtDateTime, Pager, usePaged } from "./common";

export function HistoryPanel({ caseId }: { caseId: string | null }) {
  const q = useEvents(caseId);
  const profiles = useProfiles().data ?? [];
  const cases = useCases().data ?? [];
  const [t, setT] = useState("");
  const rows = useMemo(() => (q.data ?? []).filter((e) => `${e.event_type} ${e.summary}`.toLowerCase().includes(t.toLowerCase())), [q.data, t]);
  const pg = usePaged(rows, 15);
  if (q.isLoading) return <Loading />;
  return (
    <Card title="Audit history">
      <div className="border-b p-3"><Input placeholder="Filter events…" value={t} onChange={(e) => setT(e.target.value)} className="h-9 max-w-xs" /></div>
      {rows.length === 0 ? <div className="p-4"><Empty title="No events" /></div> : (
        <>
          <Table>
            <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Event</TableHead><TableHead>Summary</TableHead>{!caseId && <TableHead>Case</TableHead>}<TableHead>Actor</TableHead></TableRow></TableHeader>
            <TableBody>
              {pg.slice.map((e) => {
                const p = profiles.find((x) => x.id === e.actor_id);
                return (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-xs">{fmtDateTime(e.created_at)}</TableCell>
                    <TableCell><Pill>{e.event_type}</Pill></TableCell>
                    <TableCell className="text-sm">{e.summary}</TableCell>
                    {!caseId && <TableCell className="text-xs">{cases.find((c) => c.id === e.case_id)?.title ?? "—"}</TableCell>}
                    <TableCell className="text-xs">{e.actor_id ? p?.full_name || p?.email || "Team member" : "System (demo seed)"}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <Pager {...pg} />
        </>
      )}
    </Card>
  );
}
