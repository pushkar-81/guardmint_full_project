import { workspaceHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCases, useOrgs } from "@/lib/db";
import { CaseStatusBadge, Empty, ErrorState, Loading, PageHeader, Pill } from "@/components/app/Status";
import { Card, fmtDate, Pager, usePaged } from "@/components/case/common";

export const Route = createFileRoute("/_authenticated/app/cases/")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s["q"] === "string" ? { q: s["q"] } : {}),
  head: () => workspaceHead("Audit Cases", "Browse organization-scoped GuardMint audit cases and their review status."),
  component: Cases,
});

function Cases() {
  const { q: initial = "" } = Route.useSearch();
  const cases = useCases();
  const orgs = useOrgs().data ?? [];
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState("all");
  const rows = useMemo(
    () => (cases.data ?? []).filter((c) => (status === "all" || c.status === status) && `${c.title} ${orgs.find((o) => o.id === c.org_id)?.name ?? ""}`.toLowerCase().includes(text.toLowerCase())),
    [cases.data, orgs, text, status],
  );
  const pg = usePaged(rows, 10);
  return (
    <div>
      <PageHeader title="Audit Cases" description="Draft → Scoped → Collecting → Reviewing → Approved → Delivered → Closed" actions={<Button asChild><Link to="/app/cases/new"><Plus className="mr-1 h-4 w-4" />New audit case</Link></Button>} />
      <Card>
        <div className="flex flex-wrap gap-2 border-b p-3">
          <Input placeholder="Search cases or organizations…" value={text} onChange={(e) => setText(e.target.value)} className="h-9 max-w-xs" />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-40" aria-label="Case status"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All statuses</SelectItem>{["draft", "scoped", "collecting", "reviewing", "approved", "delivered", "closed"].map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {cases.isLoading ? <Loading /> : cases.error ? <ErrorState error={cases.error} /> : rows.length === 0 ? <div className="p-4"><Empty title="No matching cases" /></div> : (
          <>
            <Table>
              <TableHeader><TableRow><TableHead>Case</TableHead><TableHead>Organization</TableHead><TableHead>Status</TableHead><TableHead>Environments</TableHead><TableHead>Period</TableHead></TableRow></TableHeader>
              <TableBody>
                {pg.slice.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell><Link to="/app/cases/$caseId" params={{ caseId: c.id }} className="font-medium hover:text-primary">{c.title}</Link>{c.is_demo && <Pill t="warning" className="ml-2">Demo</Pill>}</TableCell>
                    <TableCell>{orgs.find((o) => o.id === c.org_id)?.name}</TableCell>
                    <TableCell><CaseStatusBadge s={c.status} /></TableCell>
                    <TableCell className="capitalize">{c.environments.join(", ") || "—"}</TableCell>
                    <TableCell className="text-xs">{fmtDate(c.period_start)} – {fmtDate(c.period_end)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pager {...pg} />
          </>
        )}
      </Card>
    </div>
  );
}
