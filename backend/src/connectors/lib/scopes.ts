import type { ConnectorDescriptor, GrantedScopeCheck } from "./types.js";

const WRITEISH = /(^|[.:_-])(write|admin|full|manage|delete|edit)([.:_-]|$)/i;

export function refuseWriteScopes(
  granted: string[],
  descriptor: ConnectorDescriptor,
): GrantedScopeCheck {
  const refused = granted.filter((scope) => {
    const value = scope.trim();
    if (!value) return false;
    if (WRITEISH.test(value)) return true;
    return descriptor.writeScopePatterns.some((pattern) => pattern.test(value));
  });
  if (refused.length === 0) {
    return { ok: true, refused: [], reason: null };
  }
  return {
    ok: false,
    refused,
    reason: `Connection refused: granted scopes include write or admin access (${refused.join(", ")}). GuardMint accepts read-only grants only.`,
  };
}

export function awsActionsAreReadOnly(actions: string[]): GrantedScopeCheck {
  const refused = actions.filter((action) => {
    const name = action.includes(":") ? (action.split(":")[1] ?? action) : action;
    if (name === "*") return true;
    return !/^(Get|List|Describe|BatchGet)/i.test(name);
  });
  if (refused.length === 0) return { ok: true, refused: [], reason: null };
  return {
    ok: false,
    refused,
    reason: `Connection refused: AWS role can perform non-read actions (${refused.join(", ")}). The role name is not enough; effective policy must be Get/List/Describe only.`,
  };
}

export function stripeKeyIsReadOnly(key: string): GrantedScopeCheck {
  const value = key.trim();
  if (value.startsWith("rk_")) return { ok: true, refused: [], reason: null };
  return {
    ok: false,
    refused: [value.startsWith("sk_") ? "sk_ secret key" : "unrecognised Stripe key"],
    reason:
      "Connection refused: Stripe collection requires a restricted read-only key (rk_). Secret keys can write and are rejected.",
  };
}
