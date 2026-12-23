import { workspaceHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDistanceToNow } from "date-fns";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAgents, useCases, useConnections, useEvents, useEvidence, useFindings, useReports, useAccess } from "@/lib/db";
import { CONNECTORS, CONNECTION_STATUS_LABEL } from "@/lib/catalog";
import { DemoBadge, PageHeader, Pill, SeverityBadge } from "@/components/app/Status";
import { Card } from "@/components/case/common";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => workspaceHead("Overview", "Review GuardMint audit activity, evidence gaps, pending decisions and case status."),
  component: Overview,
});

const SEV_COLOR: Record<string, string> = { critical: "var(--sev-critical)", high: "var(--sev-high)", medium: "var(--sev-medium)", low: "var(--sev-low)" };

function Overview() {
  const cases = useCases().data ?? [];
  const agents = useAgents(null).data ?? [];
  const conns = useConnections().data ?? [];
  const findings = useFindings(null).data ?? [];
  const evidence = useEvidence(null).data ?? [];
  const access = useAccess(null).data ?? [];
  const reports = useReports(null).data ?? [];
  const events = useEvents(null).data ?? [];
  const demoOnly = cases.length > 0 && cases.every((c) => c.is_demo);

  const stats = [
    ["Total audit cases", cases.length],
    ["Active audits", cases.filter((c) => ["scoped", "collecting", "reviewing"].includes(c.status)).length],
    ["Agents under review", agents.length],
    ["Connected systems", conns.filter((c) => c.status === "connected").length],
    ["Verified findings", findings.filter((f) => f.status === "confirmed").length],
    ["Unknown evidence items", access.filter((a) => a.effective_status === "unknown").length + evidence.filter((e) => e.processing_status !== "accepted").length],
    ["High & critical findings", findings.filter((f) => (f.severity === "high" || f.severity === "critical") && f.status !== "rejected").length],
    ["Reports awaiting approval", reports.filter((r) => r.status === "draft").length],
  ] as const;
  const caseStatus = ["draft", "scoped", "collecting", "reviewing", "approved", "delivered", "closed"].map((s) => ({ name: s, value: cases.filter((c) => c.status === s).length }));
  const sev = ["critical", "high", "medium", "low"].map((s) => ({ name: s, value: findings.filter((f) => f.severity === s && f.status !== "rejected").length }));
  const pending = findings.filter((f) => f.status === "proposed" && (f.severity === "critical" || f.severity === "high")).slice(0, 6);

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Every number here is computed from stored audit data."
        actions={<><Button asChild variant="outline"><Link to="/app/cases/$caseId" params={{ caseId: "00000000-0000-0000-0000-0000000000c1" }}>Open demo case</Link></Button><Button asChild><Link to="/app/cases/new"><Plus className="mr-1 h-4 w-4" />New audit</Link></Button></>}
      />
      {demoOnly && <div className="mb-4"><DemoBadge /></div>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-xl border bg-card p-4 shadow-card">
            <div className="text-xs text-muted-foreground">{l}</div>
            <div className="mt-1 font-display text-2xl font-bold">{v}</div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Case status">
          <div className="h-56 p-4">
            <ResponsiveContainer><BarChart data={caseStatus}><XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} fontSize={11} width={24} tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
          </div>
        </Card>
        <Card title="Findings by severity">
          {sev.every((s) => s.value === 0) ? <p className="p-10 text-center text-sm text-muted-foreground">No findings yet — run the audit rules on a case.</p> : (
            <div className="grid h-56 grid-cols-[1fr_auto] items-center gap-4 p-4">
              <ResponsiveContainer><PieChart><Pie data={sev} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={2}>{sev.map((s) => <Cell key={s.name} fill={SEV_COLOR[s.name]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
              <ul className="space-y-2 pr-2">{sev.map((s) => <li key={s.name} className="flex items-center gap-2 text-sm"><SeverityBadge s={s.name} /><span className="font-semibold">{s.value}</span></li>)}</ul>
            </div>
          )}
        </Card>
        <Card title="Pending review" actions={<Link to="/app/findings" className="text-xs font-medium text-primary">All findings</Link>}>
          {pending.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No critical or high findings awaiting a decision.</p> : (
            <ul className="divide-y">{pending.map((f) => (
              <li key={f.id}><Link to="/app/cases/$caseId" params={{ caseId: f.case_id }} search={{ tab: "findings" }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-muted/40"><SeverityBadge s={f.severity} /><span className="truncate text-sm">{f.title}</span><ArrowRight className="h-4 w-4 text-muted-foreground" /></Link></li>
            ))}</ul>
          )}
        </Card>
        <Card title="Integration status" actions={<Link to="/app/integrations" className="text-xs font-medium text-primary">Integration center</Link>}>
          <ul className="divide-y">
            {conns.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">No connections yet.</li>}
            {conns.map((c) => (
              <li key={c.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span>{CONNECTORS.find((x) => x.key === c.connector_key)?.name ?? c.connector_key}</span>
                <span className="flex gap-1.5">{c.is_demo && <Pill t="warning">Demo</Pill>}<Pill t={c.status === "connected" ? "success" : c.status === "collection_failed" ? "danger" : "neutral"}>{CONNECTION_STATUS_LABEL[c.status] ?? c.status}</Pill></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Recent audit activity" className="lg:col-span-2" actions={<Link to="/app/history" className="text-xs font-medium text-primary">Audit history</Link>}>
          <ul className="divide-y">
            {events.slice(0, 8).map((e) => (
              <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-2.5 text-sm"><span className="truncate">{e.summary}</span><span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}</span></li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
