// Connector catalogue. `availability` reflects what this build actually implements:
// "demo" = simulated connection flow (clearly labelled), "manual" = evidence upload only,
// "planned" = not implemented. No real provider OAuth is configured yet.
export type Availability = "demo" | "manual" | "planned";

export interface Connector {
  key: string;
  name: string;
  category: string;
  availability: Availability;
  capabilities: string[];
  scopes: string[];
  initials: string;
}

export const CONNECTOR_CATEGORIES = [
  "Cloud",
  "Identity",
  "DevOps",
  "CRM",
  "Support",
  "AI and Automation",
  "Finance and Communication",
] as const;

const c = (
  key: string,
  name: string,
  category: string,
  availability: Availability,
  capabilities: string[],
  scopes: string[],
): Connector => ({
  key,
  name,
  category,
  availability,
  capabilities,
  scopes,
  initials: name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase(),
});

export const CONNECTORS: Connector[] = [
  c(
    "aws",
    "AWS",
    "Cloud",
    "demo",
    ["IAM roles & policies", "CloudTrail activity", "Access Analyzer"],
    ["SecurityAudit (read-only)"],
  ),
  c(
    "azure",
    "Azure",
    "Cloud",
    "manual",
    ["RBAC assignments", "Activity log export"],
    ["Reader", "Security Reader"],
  ),
  c(
    "gcp",
    "Google Cloud",
    "Cloud",
    "manual",
    ["IAM bindings", "Cloud Audit Logs"],
    ["roles/iam.securityReviewer"],
  ),
  c(
    "entra",
    "Microsoft Entra ID",
    "Identity",
    "planned",
    ["Service principals", "App role assignments", "Sign-in logs"],
    ["Directory.Read.All", "AuditLog.Read.All"],
  ),
  c(
    "okta",
    "Okta",
    "Identity",
    "manual",
    ["Service accounts", "App assignments", "System log"],
    ["okta.users.read", "okta.logs.read"],
  ),
  c(
    "gworkspace",
    "Google Workspace",
    "Identity",
    "planned",
    ["OAuth app grants", "Admin audit log"],
    ["admin.directory.user.readonly"],
  ),
  c(
    "github",
    "GitHub",
    "DevOps",
    "planned",
    ["App installations", "Token scopes", "Audit log"],
    ["metadata:read", "members:read", "administration:read"],
  ),
  c(
    "gitlab",
    "GitLab",
    "DevOps",
    "planned",
    ["Project access tokens", "Audit events"],
    ["read_api"],
  ),
  c(
    "bitbucket",
    "Bitbucket",
    "DevOps",
    "planned",
    ["Workspace permissions"],
    ["account", "repository"],
  ),
  c(
    "salesforce",
    "Salesforce",
    "CRM",
    "demo",
    ["Permission sets", "Profiles", "Login history"],
    ["api (read)", "refresh_token"],
  ),
  c(
    "hubspot",
    "HubSpot",
    "CRM",
    "planned",
    ["Private app scopes", "Audit log"],
    ["crm.objects.contacts.read", "settings.users.read"],
  ),
  c(
    "zendesk",
    "Zendesk",
    "Support",
    "demo",
    ["API token scopes", "Agent roles", "Audit log"],
    ["read"],
  ),
  c("intercom", "Intercom", "Support", "planned", ["App permissions"], ["read_admins"]),
  c(
    "servicenow",
    "ServiceNow",
    "Support",
    "manual",
    ["Roles & ACLs", "Approval workflows"],
    ["snc_read_only"],
  ),
  c(
    "copilot",
    "Copilot Studio",
    "AI and Automation",
    "planned",
    ["Agent connectors", "Actions"],
    ["Bots.Read.All"],
  ),
  c(
    "bedrock",
    "Amazon Bedrock",
    "AI and Automation",
    "manual",
    ["Agent action groups", "Knowledge bases"],
    ["bedrock:Get*", "bedrock:List*"],
  ),
  c(
    "vertex",
    "Vertex AI",
    "AI and Automation",
    "planned",
    ["Agent tools", "Service accounts"],
    ["aiplatform.viewer"],
  ),
  c(
    "n8n",
    "n8n",
    "AI and Automation",
    "manual",
    ["Workflow credentials", "Execution log"],
    ["Owner export"],
  ),
  c(
    "agentforce",
    "Agentforce",
    "AI and Automation",
    "planned",
    ["Agent actions", "Topics"],
    ["api (read)"],
  ),
  c(
    "stripe",
    "Stripe",
    "Finance and Communication",
    "planned",
    ["Restricted key permissions", "Event log"],
    ["rak_read"],
  ),
  c(
    "slack",
    "Slack",
    "Finance and Communication",
    "planned",
    ["App scopes", "Access logs"],
    ["admin.apps:read"],
  ),
  c(
    "m365",
    "Microsoft 365",
    "Finance and Communication",
    "planned",
    ["Graph app permissions", "Unified audit log"],
    ["AuditLog.Read.All"],
  ),
];

export const connectorByKey = (key: string | null | undefined) =>
  CONNECTORS.find((x) => x.key === key);

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  demo: "Demo connection",
  manual: "Manual evidence supported",
  planned: "Planned",
};

export const CONNECTION_STATUS_LABEL: Record<string, string> = {
  not_connected: "Not connected",
  authorization_required: "Authorization required",
  connected: "Connected",
  collection_running: "Collection running",
  collection_failed: "Collection failed",
  revoked: "Revoked",
  planned: "Planned",
};
