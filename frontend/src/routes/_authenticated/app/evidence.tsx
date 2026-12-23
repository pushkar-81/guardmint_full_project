import { workspaceHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { GlobalCasePage } from "@/components/case/GlobalCasePage";
import { caseSearch } from "@/components/case/CasePicker";
import { EvidencePanel } from "@/components/case/EvidencePanel";

export const Route = createFileRoute("/_authenticated/app/evidence")({
  validateSearch: caseSearch,
  head: () => workspaceHead("Evidence Center", "Upload and validate private audit evidence with source metadata and file provenance."),
  component: Page,
});

function Page() {
  const s = Route.useSearch();
  return (
    <GlobalCasePage path="/app/evidence" title="Evidence Center" description="Collected and uploaded evidence with provenance, hashes and processing status." current={s.case}>
      {(c) => <EvidencePanel c={c} />}
    </GlobalCasePage>
  );
}
