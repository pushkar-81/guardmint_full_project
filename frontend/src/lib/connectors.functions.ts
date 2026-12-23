import { api, apiBase, authHeader } from "@/integrations/api/client";
import type { CollectionResult, ConnectorReadiness } from "@/lib/connectors/types";

export async function getConnectorReadiness(): Promise<ConnectorReadiness[]> {
  const res = await fetch(`${apiBase()}/connectors/readiness`, { headers: authHeader() });
  if (!res.ok) throw new Error("Could not load connector readiness");
  return (await res.json()) as ConnectorReadiness[];
}

export async function collectConnectorEvidence(input: {
  data: {
    connectorKey: string;
    orgId: string;
    caseId: string;
    environment?: string;
    grantedScopes?: string[];
  };
}): Promise<CollectionResult & { evidenceId: string | null }> {
  const { data: session } = await api.auth.getSession();
  if (!session.session) throw new Error("Unauthorized");
  const res = await fetch(`${apiBase()}/connectors/collect`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeader() },
    body: JSON.stringify(input.data),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.message || "Collection failed");
  return body as CollectionResult & { evidenceId: string | null };
}
