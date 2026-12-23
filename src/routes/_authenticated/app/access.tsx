import { workspaceHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { GlobalCasePage } from "@/components/case/GlobalCasePage";
import { caseSearch } from "@/components/case/CasePicker";
import { AccessPanel } from "@/components/case/AccessPanel";
import { ApprovalsPanel } from "@/components/case/ApprovalsPanel";
import { WorkflowGuide } from '@/components/app/WorkflowGuide';
import { GUIDES } from '@/lib/guidance';

export const Route = createFileRoute("/_authenticated/app/access")({
  validateSearch: caseSearch,
  head: () => workspaceHead("Access Mapping", "Compare AI-agent access and verify downstream approval controls for the selected audit case."),
  component: Page,
});

function Page() {
  const s = Route.useSearch();
  return (
    <GlobalCasePage path="/app/access" title="Access Mapping" description="Declared, configured, effective and observed access — kept separate. No proof means Unknown." current={s.case}>
      {(c) => <div className="space-y-6"><AccessPanel c={c} />{GUIDES['approvals'] && <WorkflowGuide guide={GUIDES['approvals']} />}<ApprovalsPanel c={c} /></div>}
    </GlobalCasePage>
  );
}
