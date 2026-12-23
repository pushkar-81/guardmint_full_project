import { useNavigate } from "@tanstack/react-router";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEMO_CASE_ID, useCases } from "@/lib/db";

// Shared case selector for the global pages; selection lives in the URL (?case=).
export function useCaseParam(current: string | undefined) {
  const cases = useCases().data ?? [];
  const id = current ?? cases.find((c) => c.id === DEMO_CASE_ID)?.id ?? cases[0]?.id;
  return { caseId: id, cases };
}

export type CasePath = "/app/agents" | "/app/evidence" | "/app/access" | "/app/findings" | "/app/reports";
export function CasePicker({ value, path }: { value: string | undefined; path: CasePath }) {
  const cases = useCases().data ?? [];
  const navigate = useNavigate();
  return (
    <Select value={value ?? ""} onValueChange={(v) => navigate({ to: path, search: { case: v } })}>
      <SelectTrigger className="w-full sm:w-80" aria-label="Audit case"><SelectValue placeholder="Choose an audit case" /></SelectTrigger>
      <SelectContent>
        {cases.map((c) => (
          <SelectItem key={c.id} value={c.id}>{c.title}{c.is_demo ? " · Demo" : ""}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export const caseSearch = (s: Record<string, unknown>): { case?: string } =>
  typeof s["case"] === "string" ? { case: s["case"] } : {};
