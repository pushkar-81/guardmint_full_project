import type { ProviderGrant } from "./types.js";

export function mapStripeAccount(body: unknown): ProviderGrant[] {
  const account = body as { id?: string; business_profile?: { name?: string } };
  const id = account.id ?? "stripe-account";
  return [
    {
      identity: id,
      account_role: "restricted key",
      resource: "account",
      action: "account:read",
      configured_permission: "rak_read",
      grant_path: "restricted API key",
      observed_activity: null,
    },
  ];
}
