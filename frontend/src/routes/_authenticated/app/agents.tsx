import { workspaceHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { GlobalCasePage } from "@/components/case/GlobalCasePage";
import { caseSearch } from "@/components/case/CasePicker";
import { AgentsPanel } from "@/components/case/AgentsPanel";

export const Route = createFileRoute("/_authenticated/app/agents")({
  validateSearch: caseSearch,
  head: () => workspaceHead("AI Agent Registry", "Register audited AI agents, accountable owners, service identities and intended actions."),
  component: Page,
});

function Page() {
  const s = Route.useSearch();
  return (
    <GlobalCasePage path="/app/agents" title="AI Agent Registry" description="Agents under audit, their owners, identities, intended and sensitive actions." current={s.case}>
      {(c) => <AgentsPanel c={c} />}
    </GlobalCasePage>
  );
}
