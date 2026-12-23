import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useCase } from "@/lib/db";
import { Empty, Loading, PageHeader, DemoBadge } from "@/components/app/Status";
import { CasePicker, useCaseParam, type CasePath } from "./CasePicker";
import type { AuditCase } from "@/lib/db";

export function GlobalCasePage({ path, title, description, current, children }: { path: CasePath; title: string; description: string; current: string | undefined; children: (c: AuditCase) => ReactNode }) {
  const { caseId, cases } = useCaseParam(current);
  const q = useCase(caseId);
  return (
    <div>
      <PageHeader title={title} description={description} actions={<CasePicker value={caseId} path={path} />} />
      {cases.length === 0 ? (
        <Empty title="No audit cases yet"><Link to="/app/cases/new" className="text-primary hover:underline">Create an audit case</Link></Empty>
      ) : q.isLoading || !q.data ? <Loading /> : (
        <>
          {q.data.is_demo && <div className="mb-4"><DemoBadge /></div>}
          {children(q.data)}
        </>
      )}
    </div>
  );
}
