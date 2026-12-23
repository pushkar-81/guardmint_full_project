import { workspaceHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCase, useOrgs } from "@/lib/db";
import { CaseStatusBadge, DemoBadge, Empty, ErrorState, Loading } from "@/components/app/Status";
import { OverviewPanel } from "@/components/case/OverviewPanel";
import { AgentsPanel } from "@/components/case/AgentsPanel";
import { SystemsPanel } from "@/components/case/SystemsPanel";
import { EvidencePanel } from "@/components/case/EvidencePanel";
import { AccessPanel } from "@/components/case/AccessPanel";
import { ApprovalsPanel } from "@/components/case/ApprovalsPanel";
import { FindingsPanel } from "@/components/case/FindingsPanel";
import { ReportsPanel } from "@/components/case/ReportsPanel";
import { RemediationPanel } from "@/components/case/RemediationPanel";
import { HistoryPanel } from "@/components/case/HistoryPanel";

const TABS = ["overview", "agents", "systems", "evidence", "access", "approvals", "findings", "reports", "remediation", "history"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/_authenticated/app/cases/$caseId")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } =>
    typeof s["tab"] === "string" && (TABS as readonly string[]).includes(s["tab"]) ? { tab: s["tab"] as Tab } : {},
  head: () => workspaceHead("Audit case", "Review GuardMint case scope, evidence, access, findings and approved report revisions."),
  component: CaseWorkspace,
});

function CaseWorkspace() {
  const { caseId } = Route.useParams();
  const { tab = "overview" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = useCase(caseId);
  const org = (useOrgs().data ?? []).find((o) => o.id === q.data?.org_id);
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorState error={q.error} />;
  const c = q.data;
  if (!c) return <Empty title="Case not found">It may have been deleted or you don't have access.</Empty>;
  return (
    <div>
      <Link to="/app/cases" className="mb-3 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />Audit cases</Link>
      <div className="mb-6 grid grid-cols-1 gap-2 sm:flex sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{c.title}</h1>
          <p className="text-sm text-muted-foreground">{org?.name} · {c.environments.join(", ")}</p>
        </div>
        <div className="flex gap-2"><CaseStatusBadge s={c.status} />{c.is_demo && <DemoBadge />}</div>
      </div>
      <Tabs value={tab} onValueChange={(v) => navigate({ search: { tab: v as Tab } })}>
        <TabsList className="mb-6 h-auto flex-wrap justify-start">
          {TABS.map((t) => <TabsTrigger key={t} value={t} className="capitalize">{t === "access" ? "Access map" : t}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="overview"><OverviewPanel key={c.updated_at} c={c} /></TabsContent>
        <TabsContent value="agents"><AgentsPanel c={c} /></TabsContent>
        <TabsContent value="systems"><SystemsPanel c={c} /></TabsContent>
        <TabsContent value="evidence"><EvidencePanel c={c} /></TabsContent>
        <TabsContent value="access"><AccessPanel c={c} /></TabsContent>
        <TabsContent value="approvals"><ApprovalsPanel c={c} /></TabsContent>
        <TabsContent value="findings"><FindingsPanel c={c} /></TabsContent>
        <TabsContent value="reports"><ReportsPanel c={c} /></TabsContent>
        <TabsContent value="remediation"><RemediationPanel c={c} /></TabsContent>
        <TabsContent value="history"><HistoryPanel caseId={c.id} /></TabsContent>
      </Tabs>
    </div>
  );
}
