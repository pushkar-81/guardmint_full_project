import { workspaceHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { GlobalCasePage } from "@/components/case/GlobalCasePage";
import { caseSearch } from "@/components/case/CasePicker";
import { FindingsPanel } from "@/components/case/FindingsPanel";
import { RemediationPanel } from "@/components/case/RemediationPanel";
import { WorkflowGuide } from '@/components/app/WorkflowGuide';
import { GUIDES } from '@/lib/guidance';

export const Route = createFileRoute("/_authenticated/app/findings")({
  validateSearch: caseSearch,
  head: () => workspaceHead("Findings", "Inspect deterministic audit findings, reviewer decisions and customer-owned follow-up actions."),
  component: Page,
});

function Page() {
  const s = Route.useSearch();
  return (
    <GlobalCasePage path="/app/findings" title="Findings" description="Rule-proposed findings awaiting or carrying an independent reviewer decision." current={s.case}>
      {(c) => <div className="space-y-6"><FindingsPanel c={c} />{GUIDES['remediation'] && <WorkflowGuide guide={GUIDES['remediation']} />}<RemediationPanel c={c} /></div>}
    </GlobalCasePage>
  );
}
