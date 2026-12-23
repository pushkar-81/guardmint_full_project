import { CONNECTOR_REGISTRY, connectorDescriptor } from "./lib/registry.js";
import type { ConnectorReadiness } from "./lib/types.js";

export function connectorReadiness(key?: string): ConnectorReadiness[] {
  const list = key ? CONNECTOR_REGISTRY.filter((c) => c.key === key) : CONNECTOR_REGISTRY;
  return list.map((descriptor) => {
    const missingSecrets = descriptor.secretEnv.filter((name) => !process.env[name]);
    return {
      key: descriptor.key,
      name: descriptor.name,
      status: missingSecrets.length ? "credentials_missing" : "ready",
      missingSecrets,
      authType: descriptor.authType,
      readScopes: descriptor.readScopes,
    };
  });
}

export function requireConnectorSecrets(
  key: string,
): { ok: true } | { ok: false; missing: string[]; reason: string } {
  const descriptor = connectorDescriptor(key);
  if (!descriptor) return { ok: false, missing: [], reason: "Unknown connector" };
  const missing = descriptor.secretEnv.filter((name) => !process.env[name]);
  if (missing.length) {
    return {
      ok: false,
      missing,
      reason: `${descriptor.name} live collection needs provider secrets (${missing.join(", ")}). A ChatGPT or OpenAI key cannot read this tool.`,
    };
  }
  return { ok: true };
}

export function stripeRestrictedKey(): string | null {
  return process.env["STRIPE_RESTRICTED_KEY"] ?? null;
}
