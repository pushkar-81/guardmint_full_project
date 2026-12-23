import type { ConnectorDescriptor, MappedEvidenceRow, ProviderGrant } from "./types.js";

const SENSITIVE = /(delete|refund|admin|write|transfer|payout|export|invite)/i;

export function mapGrantToEvidence(
  grant: ProviderGrant,
  descriptor: ConnectorDescriptor,
  environment: string,
): MappedEvidenceRow {
  const observed = grant.observed_activity?.trim() ?? "";
  return {
    agent: "",
    identity: grant.identity.trim(),
    system: descriptor.systemName,
    account_role: grant.account_role?.trim() ?? "",
    resource: grant.resource.trim(),
    action: grant.action.trim().toLowerCase(),
    environment: (grant.environment ?? environment).trim().toLowerCase() || "production",
    intended_purpose: "",
    configured_permission: grant.configured_permission?.trim() ?? "",
    // Current importer rule: verified requires observed proof. A permission pull alone is reported.
    effective_status: observed ? "verified" : "reported",
    observed_activity: observed,
    grant_path: grant.grant_path?.trim() ?? "",
    approval_required: "false",
    is_sensitive: SENSITIVE.test(grant.action) ? "true" : "false",
  };
}

export function unknownGapRow(
  descriptor: ConnectorDescriptor,
  environment: string,
  resource: string,
  action: string,
): MappedEvidenceRow {
  return {
    agent: "",
    identity: "uncollected",
    system: descriptor.systemName,
    account_role: "",
    resource,
    action,
    environment,
    intended_purpose: "",
    configured_permission: "",
    effective_status: "unknown",
    observed_activity: "",
    grant_path: "",
    approval_required: "false",
    is_sensitive: "false",
  };
}

export function unlinkedIdentities(rows: MappedEvidenceRow[], agentIdentities: string[]): string[] {
  const known = new Set(agentIdentities.map((id) => id.trim().toLowerCase()).filter(Boolean));
  return [
    ...new Set(
      rows
        .map((r) => r.identity)
        .filter((id) => id && id !== "uncollected" && !known.has(id.toLowerCase())),
    ),
  ];
}
