import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { collectConnectorEvidence, getConnectorReadiness } from "@/lib/connectors.functions";
import { connectorDescriptor } from "@/lib/connectors/registry";
import { errMsg, useCases, useInvalidate, useRoles } from "@/lib/db";
import { Card, Field } from "@/components/case/common";
import { Pill } from "@/components/app/Status";
import { useQuery } from "@tanstack/react-query";

export function ConnectorCollectPanel({ connectorKey }: { connectorKey: string }) {
  const descriptor = connectorDescriptor(connectorKey);
  const cases = (useCases().data ?? []).filter((c) => !c.is_demo);
  const { canOperate } = useRoles();
  const inv = useInvalidate();
  const [caseId, setCaseId] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const readiness = useQuery({
    queryKey: ["connector-readiness"],
    queryFn: () => getConnectorReadiness(),
  });
  if (!descriptor) return null;
  const ready = readiness.data?.find((r) => r.key === descriptor.key);
  const selected = caseId || cases.find((c) => canOperate(c.org_id))?.id || "";
  const current = cases.find((c) => c.id === selected);

  async function collect() {
    if (!consent) {
      toast.error("An authorised administrator must consent first");
      return;
    }
    if (!current) {
      toast.error("Choose a non-demo audit case");
      return;
    }
    if (!canOperate(current.org_id)) {
      toast.error("You need the operator or admin role");
      return;
    }
    setBusy(true);
    try {
      const result = await collectConnectorEvidence({
        data: {
          connectorKey,
          orgId: current.org_id,
          caseId: current.id,
          environment: current.environments[0] ?? "production",
        },
      });
      await inv("evidence", "access_records", "audit_events", "connections");
      if (result.status === "failed") toast.error(result.partialReason ?? "Collection failed");
      else if (result.status === "partial")
        toast.warning(
          `Partial collection. Gaps are UNKNOWN. ${result.rows.length} record(s) stored.`,
        );
      else toast.success(`Collected ${result.rows.length} read-only record(s)`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Read-only connector">
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap gap-2">
          <Pill>Auth: {descriptor.authType.replace("_", " ")}</Pill>
          <Pill t={ready?.status === "ready" ? "success" : "warning"}>
            {ready?.status === "ready" ? "Provider secrets present" : "Provider secrets missing"}
          </Pill>
        </div>
        <p className="text-sm text-muted-foreground">
          GuardMint will request {descriptor.readScopes.join(", ")} and refuse the connection if any
          write or admin scope is granted. Collection uses GET-only allow-listed calls. Failed calls
          become UNKNOWN and the run is PARTIAL.
        </p>
        {ready?.status !== "ready" && (
          <p className="text-sm text-muted-foreground">
            Live reading needs this tool’s own secrets ({descriptor.secretEnv.join(", ")}). A
            ChatGPT or OpenAI key cannot read {descriptor.name}.
          </p>
        )}
        {cases.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Create an organization case before collecting live evidence. The demo case stays
            synthetic.
          </p>
        ) : (
          <>
            <Field label="Audit case">
              <Select value={selected} onValueChange={setCaseId}>
                <SelectTrigger aria-label="Audit case">
                  <SelectValue placeholder="Choose a case" />
                </SelectTrigger>
                <SelectContent>
                  {cases.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <label className="flex items-start gap-2 text-sm">
              <Checkbox
                checked={consent}
                onCheckedChange={(v) => setConsent(!!v)}
                className="mt-0.5"
              />
              I am an authorised administrator and consent to read-only collection from{" "}
              {descriptor.name}.
            </label>
            <Button className="w-full" onClick={collect} disabled={busy || readiness.isLoading}>
              <ShieldCheck className="mr-1 h-4 w-4" />
              {busy ? "Collecting…" : "Collect read-only evidence"}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
