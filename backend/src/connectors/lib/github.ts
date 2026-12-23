import type { ProviderGrant } from "./types.js";

export function mapGitHubRepos(body: unknown): ProviderGrant[] {
  const repos = Array.isArray((body as { repositories?: unknown }).repositories)
    ? (body as { repositories: { full_name?: string; permissions?: Record<string, boolean> }[] })
        .repositories
    : [];
  const grants: ProviderGrant[] = [];
  for (const repo of repos) {
    const name = repo.full_name ?? "unknown-repo";
    const perms = repo.permissions ?? {};
    for (const [action, allowed] of Object.entries(perms)) {
      if (!allowed) continue;
      grants.push({
        identity: "github-installation",
        account_role: "GitHub App installation",
        resource: name,
        action: `repo:${action}`,
        configured_permission: `permissions.${action}`,
        grant_path: "GitHub App installation",
        observed_activity: null,
      });
    }
  }
  return grants;
}

export function mapGitHubMembers(body: unknown): ProviderGrant[] {
  const members = Array.isArray(body) ? (body as { login?: string; id?: number }[]) : [];
  return members.map((m) => ({
    identity: m.login ?? `github-user-${m.id ?? "unknown"}`,
    account_role: "org member",
    resource: "organization",
    action: "members:read",
    configured_permission: "members:read",
    grant_path: "organization membership",
    observed_activity: null,
  }));
}
