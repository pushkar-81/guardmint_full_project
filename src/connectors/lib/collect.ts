import { processRows, type ExistingRecord } from "./importer.js";
import { assertAllowListed } from "./allowlist.js";
import { sha256Hex } from "./checksum.js";
import { mapGrantToEvidence, unknownGapRow, unlinkedIdentities } from "./mapping.js";
import { connectorDescriptor } from "./registry.js";
import { awsActionsAreReadOnly, refuseWriteScopes, stripeKeyIsReadOnly } from "./scopes.js";
import type {
  CollectionCall,
  CollectionResult,
  ConnectorDescriptor,
  MappedEvidenceRow,
  ProviderGrant,
} from "./types.js";

export interface CollectInput {
  connectorKey: string;
  environment: string;
  grantedScopes: string[];
  awsActions?: string[];
  stripeKeyPrefix?: string;
  agentIdentities?: string[];
  existing?: ExistingRecord[];
  fetchImpl?: typeof fetch;
  headers?: Record<string, string>;
  pulls: {
    url: string;
    resource: string;
    action: string;
    map: (body: unknown) => ProviderGrant[];
  }[];
}

export async function collectReadOnly(input: CollectInput): Promise<CollectionResult> {
  const descriptor = connectorDescriptor(input.connectorKey);
  if (!descriptor) {
    return failed(input.connectorKey, "Unknown connector");
  }

  const scopeCheck = refuseWriteScopes(input.grantedScopes, descriptor);
  if (!scopeCheck.ok) return failed(descriptor.key, scopeCheck.reason ?? "Write scopes refused");

  if (descriptor.key === "aws") {
    const aws = awsActionsAreReadOnly(input.awsActions ?? []);
    if (!aws.ok) return failed(descriptor.key, aws.reason ?? "AWS role is not read-only");
  }
  if (descriptor.key === "stripe") {
    const stripe = stripeKeyIsReadOnly(input.stripeKeyPrefix ?? "");
    if (!stripe.ok) return failed(descriptor.key, stripe.reason ?? "Stripe key is not read-only");
  }

  const fetchImpl = input.fetchImpl ?? fetch;
  const calls: CollectionCall[] = [];
  const grants: ProviderGrant[] = [];
  const gaps: string[] = [];
  const gapRows: MappedEvidenceRow[] = [];

  for (const pull of input.pulls) {
    try {
      assertAllowListed("GET", pull.url, descriptor);
      const res = await fetchImpl(
        pull.url,
        input.headers ? { method: "GET", headers: input.headers } : { method: "GET" },
      );
      if (!res.ok) {
        calls.push({
          method: "GET",
          url: pull.url,
          ok: false,
          status: res.status,
          error: `HTTP ${res.status}`,
        });
        gaps.push(`${pull.resource} ${pull.action}: HTTP ${res.status}`);
        gapRows.push(unknownGapRow(descriptor, input.environment, pull.resource, pull.action));
        continue;
      }
      const body: unknown = await res.json();
      calls.push({ method: "GET", url: pull.url, ok: true, status: res.status, error: null });
      grants.push(...pull.map(body));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Collection call failed";
      calls.push({ method: "GET", url: pull.url, ok: false, status: null, error: message });
      gaps.push(`${pull.resource} ${pull.action}: ${message}`);
      gapRows.push(unknownGapRow(descriptor, input.environment, pull.resource, pull.action));
    }
  }

  const mapped = grants.map((g) => mapGrantToEvidence(g, descriptor, input.environment));
  const rows = [...mapped, ...gapRows];
  const imported = processRows(rows as unknown as Record<string, unknown>[], input.existing ?? []);
  const accepted = imported.filter((r) => r.row).map((r) => toMapped(r.row!, rows[r.index]!));
  const checksum = await sha256Hex(
    JSON.stringify({ connector: descriptor.key, calls, rows: accepted }),
  );
  const status =
    calls.length === 0
      ? "failed"
      : gaps.length === 0
        ? "complete"
        : accepted.length > 0
          ? "partial"
          : "failed";

  return {
    connector: descriptor.key,
    runId: crypto.randomUUID(),
    status,
    checksum,
    calls,
    rows: accepted,
    gaps,
    unlinkedIdentities: unlinkedIdentities(accepted, input.agentIdentities ?? []),
    partialReason: gaps.length ? "One or more read-only calls failed; gaps are UNKNOWN." : null,
  };
}

export function missingCredentialResult(
  descriptor: ConnectorDescriptor,
  missing: string[],
): CollectionResult {
  return failed(descriptor.key, `Live collection is not available: missing ${missing.join(", ")}.`);
}

function failed(connector: string, reason: string): CollectionResult {
  return {
    connector,
    runId: crypto.randomUUID(),
    status: "failed",
    checksum: "",
    calls: [],
    rows: [],
    gaps: [reason],
    unlinkedIdentities: [],
    partialReason: reason,
  };
}

function toMapped(
  row: NonNullable<ReturnType<typeof processRows>[number]["row"]>,
  original: MappedEvidenceRow,
): MappedEvidenceRow {
  return {
    ...original,
    identity: row.identity,
    system: row.system_name,
    account_role: row.account_role ?? "",
    resource: row.resource,
    action: row.action,
    environment: row.environment,
    configured_permission: row.configured_permission ?? "",
    effective_status:
      row.effective_status === "verified" || row.effective_status === "reported"
        ? row.effective_status
        : "unknown",
    observed_activity: row.observed_activity ?? "",
    grant_path: row.grant_path ?? "",
  };
}
