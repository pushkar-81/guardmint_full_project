import { workspaceHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { GlobalCasePage } from "@/components/case/GlobalCasePage";
import { caseSearch } from "@/components/case/CasePicker";
import { ReportsPanel } from "@/components/case/ReportsPanel";

export const Route = createFileRoute("/_authenticated/app/reports")({
  validateSearch: caseSearch,
  head: () => workspaceHead("Reports", "Review frozen audit revisions and export independently approved GuardMint reports."),
  component: Page,
});

function Page() {
  const s = Route.useSearch();
  return (
    <GlobalCasePage path="/app/reports" title="Reports" description="Frozen, reviewer-approved report revisions. Only approved revisions can be exported." current={s.case}>
      {(c) => <ReportsPanel c={c} />}
    </GlobalCasePage>
  );
}
