import type { ConnectorDescriptor } from "./types.js";

const write = (...patterns: string[]) => patterns.map((p) => new RegExp(p, "i"));

export const CONNECTOR_REGISTRY: ConnectorDescriptor[] = [
  {
    key: "github",
    name: "GitHub",
    version: 1,
    rollout: 1,
    authType: "github_app",
    readScopes: ["metadata:read", "members:read", "administration:read"],
    writeScopePatterns: write(
      ":write$",
      "^admin:",
      "administration:write",
      "contents:write",
      "members:write",
    ),
    allowList: [
      { method: "GET", host: "api.github.com", pathPrefix: "/installation/repositories" },
      { method: "GET", host: "api.github.com", pathPrefix: "/orgs/" },
      { method: "GET", host: "api.github.com", pathPrefix: "/repos/" },
      { method: "GET", host: "api.github.com", pathPrefix: "/installation" },
    ],
    secretEnv: ["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "GITHUB_INSTALLATION_ID"],
    systemName: "GitHub",
  },
  {
    key: "aws",
    name: "AWS",
    version: 1,
    rollout: 1,
    authType: "aws_sts",
    readScopes: ["SecurityAudit", "Get*", "List*", "Describe*"],
    writeScopePatterns: write(
      "^(Put|Create|Delete|Update|Attach|Detach|PassRole|Tag|Untag|Start|Stop|Terminate)",
      ":\\*$",
    ),
    allowList: [
      { method: "GET", host: "iam.amazonaws.com", pathPrefix: "/" },
      { method: "GET", host: "sts.amazonaws.com", pathPrefix: "/" },
      { method: "GET", host: "access-analyzer.amazonaws.com", pathPrefix: "/" },
      { method: "GET", host: "cloudtrail.amazonaws.com", pathPrefix: "/" },
    ],
    secretEnv: ["AWS_ROLE_ARN", "AWS_EXTERNAL_ID", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"],
    systemName: "AWS",
  },
  {
    key: "salesforce",
    name: "Salesforce",
    version: 1,
    rollout: 2,
    authType: "oauth2",
    readScopes: ["api", "refresh_token"],
    writeScopePatterns: write("full", "web", "write", "edit", "delete"),
    allowList: [
      { method: "GET", host: "login.salesforce.com", pathPrefix: "/services/oauth2/" },
      { method: "GET", host: "salesforce.com", pathPrefix: "/services/data/" },
    ],
    secretEnv: ["SALESFORCE_CLIENT_ID", "SALESFORCE_CLIENT_SECRET"],
    systemName: "Salesforce",
  },
  {
    key: "zendesk",
    name: "Zendesk",
    version: 1,
    rollout: 2,
    authType: "oauth2",
    readScopes: ["read"],
    writeScopePatterns: write("write", "tickets:write", "users:write"),
    allowList: [{ method: "GET", host: "zendesk.com", pathPrefix: "/api/v2/" }],
    secretEnv: ["ZENDESK_CLIENT_ID", "ZENDESK_CLIENT_SECRET", "ZENDESK_SUBDOMAIN"],
    systemName: "Zendesk",
  },
  {
    key: "hubspot",
    name: "HubSpot",
    version: 1,
    rollout: 2,
    authType: "oauth2",
    readScopes: ["crm.objects.contacts.read", "settings.users.read"],
    writeScopePatterns: write("\\.write$", "write"),
    allowList: [{ method: "GET", host: "api.hubapi.com", pathPrefix: "/" }],
    secretEnv: ["HUBSPOT_CLIENT_ID", "HUBSPOT_CLIENT_SECRET"],
    systemName: "HubSpot",
  },
  {
    key: "stripe",
    name: "Stripe",
    version: 1,
    rollout: 3,
    authType: "restricted_key",
    readScopes: ["rak_read"],
    writeScopePatterns: write("^sk_(live|test)_", "write"),
    allowList: [{ method: "GET", host: "api.stripe.com", pathPrefix: "/v1/" }],
    secretEnv: ["STRIPE_RESTRICTED_KEY"],
    systemName: "Stripe",
  },
];

export const FIRST_CUT_KEYS = CONNECTOR_REGISTRY.map((c) => c.key);

export const connectorDescriptor = (key: string | null | undefined) =>
  CONNECTOR_REGISTRY.find((c) => c.key === key) ?? null;
