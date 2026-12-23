import { workspaceHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { HistoryPanel } from "@/components/case/HistoryPanel";
import { PageHeader } from "@/components/app/Status";

export const Route = createFileRoute("/_authenticated/app/history")({
  head: () => workspaceHead("Audit History", "Inspect permitted GuardMint activity, review decisions and report export events."),
  component: () => (
    <div>
      <PageHeader title="Audit History" description="Metadata-only log of case, scope, connector, evidence, rule, review and export events. Raw evidence and secrets are never logged." />
      <HistoryPanel caseId={null} />
    </div>
  ),
});
