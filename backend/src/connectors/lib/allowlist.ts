import type { AllowListEntry, ConnectorDescriptor } from "./types.js";

export function isAllowListed(
  method: string,
  url: string,
  descriptor: ConnectorDescriptor,
): boolean {
  if (method.toUpperCase() !== "GET") return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  return descriptor.allowList.some(
    (entry) => hostMatches(parsed.hostname, entry) && parsed.pathname.startsWith(entry.pathPrefix),
  );
}

export function assertAllowListed(
  method: string,
  url: string,
  descriptor: ConnectorDescriptor,
): void {
  if (!isAllowListed(method, url, descriptor)) {
    throw new Error(
      `Blocked outbound call: ${method} ${url} is not on the ${descriptor.name} read-only allow-list.`,
    );
  }
}

function hostMatches(hostname: string, entry: AllowListEntry): boolean {
  return hostname === entry.host || hostname.endsWith(`.${entry.host}`);
}
