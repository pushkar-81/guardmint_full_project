export type ConnectorAuthType = "github_app" | "aws_sts" | "oauth2" | "restricted_key";
export type CollectionStatus = "complete" | "partial" | "failed";
export type ReadinessStatus = "credentials_missing" | "ready" | "unsupported";

export interface AllowListEntry {
  method: "GET";
  host: string;
  pathPrefix: string;
}

export interface ConnectorDescriptor {
  key: string;
  name: string;
  version: number;
  rollout: number;
  authType: ConnectorAuthType;
  readScopes: string[];
  writeScopePatterns: RegExp[];
  allowList: AllowListEntry[];
  secretEnv: string[];
  systemName: string;
}

export interface GrantedScopeCheck {
  ok: boolean;
  refused: string[];
  reason: string | null;
}

export interface ProviderGrant {
  identity: string;
  account_role: string | null;
  resource: string;
  action: string;
  configured_permission: string | null;
  grant_path: string | null;
  observed_activity: string | null;
  environment?: string;
}

export interface MappedEvidenceRow {
  agent: string;
  identity: string;
  system: string;
  account_role: string;
  resource: string;
  action: string;
  environment: string;
  intended_purpose: string;
  configured_permission: string;
  effective_status: "verified" | "reported" | "unknown";
  observed_activity: string;
  grant_path: string;
  approval_required: string;
  is_sensitive: string;
}

export interface CollectionCall {
  method: "GET";
  url: string;
  ok: boolean;
  status: number | null;
  error: string | null;
}

export interface CollectionResult {
  connector: string;
  runId: string;
  status: CollectionStatus;
  checksum: string;
  calls: CollectionCall[];
  rows: MappedEvidenceRow[];
  gaps: string[];
  unlinkedIdentities: string[];
  partialReason: string | null;
}

export interface ConnectorReadiness {
  key: string;
  name: string;
  status: ReadinessStatus;
  missingSecrets: string[];
  authType: ConnectorAuthType;
  readScopes: string[];
}
