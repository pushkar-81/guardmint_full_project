import { describe, expect, it, vi } from "vitest";
import { isAllowListed } from "@/lib/connectors/allowlist";
import { collectReadOnly } from "@/lib/connectors/collect";
import { mapGitHubRepos } from "@/lib/connectors/github";
import { mapGrantToEvidence } from "@/lib/connectors/mapping";
import { connectorDescriptor } from "@/lib/connectors/registry";
import {
  awsActionsAreReadOnly,
  refuseWriteScopes,
  stripeKeyIsReadOnly,
} from "@/lib/connectors/scopes";

const github = connectorDescriptor("github")!;
const aws = connectorDescriptor("aws")!;
const stripe = connectorDescriptor("stripe")!;

describe("connector safety gates", () => {
  it("refuses GitHub write scopes", () => {
    const check = refuseWriteScopes(["metadata:read", "contents:write"], github);
    expect(check.ok).toBe(false);
    expect(check.refused).toContain("contents:write");
  });
  it("accepts GitHub read scopes", () => {
    expect(refuseWriteScopes(["metadata:read", "members:read"], github).ok).toBe(true);
  });
  it("refuses AWS actions that are not Get/List/Describe", () => {
    expect(awsActionsAreReadOnly(["iam:GetRole", "iam:PutRolePolicy"]).ok).toBe(false);
    expect(awsActionsAreReadOnly(["iam:GetRole", "iam:ListRoles"]).ok).toBe(true);
  });
  it("refuses Stripe secret keys", () => {
    expect(stripeKeyIsReadOnly("sk_test_123").ok).toBe(false);
    expect(stripeKeyIsReadOnly("rk_test_123").ok).toBe(true);
  });
  it("allows only HTTPS GET URLs on the allow-list", () => {
    expect(isAllowListed("GET", "https://api.github.com/installation/repositories", github)).toBe(
      true,
    );
    expect(isAllowListed("POST", "https://api.github.com/installation/repositories", github)).toBe(
      false,
    );
    expect(isAllowListed("GET", "https://evil.example/installation/repositories", github)).toBe(
      false,
    );
    expect(isAllowListed("GET", "https://api.stripe.com/v1/account", stripe)).toBe(true);
    expect(isAllowListed("GET", "https://iam.amazonaws.com/", aws)).toBe(true);
  });
});

describe("connector mapping and collection", () => {
  it("maps a permission pull without activity as reported", () => {
    const row = mapGrantToEvidence(
      {
        identity: "github-installation",
        account_role: "GitHub App installation",
        resource: "acme/app",
        action: "repo:pull",
        configured_permission: "permissions.pull",
        grant_path: "GitHub App installation",
        observed_activity: null,
      },
      github,
      "production",
    );
    expect(row.effective_status).toBe("reported");
    expect(row.system).toBe("GitHub");
  });
  it("marks a failed allow-listed call as partial and UNKNOWN", async () => {
    const fetchImpl = vi.fn(
      async () => new Response("nope", { status: 500 }),
    ) as unknown as typeof fetch;
    const result = await collectReadOnly({
      connectorKey: "github",
      environment: "production",
      grantedScopes: ["metadata:read"],
      fetchImpl,
      pulls: [
        {
          url: "https://api.github.com/installation/repositories",
          resource: "repositories",
          action: "repo:read",
          map: mapGitHubRepos,
        },
      ],
    });
    expect(result.status).toBe("partial");
    expect(result.rows[0]?.effective_status).toBe("unknown");
    expect(result.gaps[0]).toMatch(/HTTP 500/);
  });
  it("maps a successful GitHub pull into evidence rows", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({
        repositories: [{ full_name: "acme/app", permissions: { pull: true, push: false } }],
      }),
    ) as unknown as typeof fetch;
    const result = await collectReadOnly({
      connectorKey: "github",
      environment: "production",
      grantedScopes: ["metadata:read"],
      fetchImpl,
      pulls: [
        {
          url: "https://api.github.com/installation/repositories",
          resource: "repositories",
          action: "repo:read",
          map: mapGitHubRepos,
        },
      ],
    });
    expect(result.status).toBe("complete");
    expect(result.rows[0]?.resource).toBe("acme/app");
    expect(result.rows[0]?.action).toBe("repo:pull");
    expect(result.checksum.startsWith("sha256:")).toBe(true);
  });
  it("refuses collection when write scopes are present", async () => {
    const result = await collectReadOnly({
      connectorKey: "github",
      environment: "production",
      grantedScopes: ["contents:write"],
      pulls: [],
    });
    expect(result.status).toBe("failed");
    expect(result.partialReason).toMatch(/refused/i);
  });
});
