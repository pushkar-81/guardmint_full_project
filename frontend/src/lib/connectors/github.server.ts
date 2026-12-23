import { createSign } from "node:crypto";

export async function githubInstallationToken(): Promise<string> {
  const existing = process.env["GITHUB_INSTALLATION_TOKEN"];
  if (existing) return existing;

  const appId = process.env["GITHUB_APP_ID"];
  const privateKey = process.env["GITHUB_APP_PRIVATE_KEY"]?.replace(/\\n/g, "\n");
  const installationId = process.env["GITHUB_INSTALLATION_ID"];
  if (!appId || !privateKey || !installationId) {
    throw new Error("GitHub App credentials are incomplete.");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({ iat: now - 30, exp: now + 540, iss: appId }),
  ).toString("base64url");
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  const jwt = `${header}.${payload}.${signer.sign(privateKey, "base64url")}`;

  const res = await fetch(
    `https://api.github.com/app/installations/${installationId}/access_tokens`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${jwt}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
    },
  );
  if (!res.ok) throw new Error(`GitHub installation token request failed (${res.status}).`);
  const body = (await res.json()) as { token?: string; permissions?: Record<string, string> };
  if (!body.token) throw new Error("GitHub did not return an installation token.");
  const writePerms = Object.entries(body.permissions ?? {}).filter(([, level]) => level !== "read");
  if (writePerms.length) {
    throw new Error(
      `Connection refused: GitHub installation granted non-read permissions (${writePerms.map(([k]) => k).join(", ")}).`,
    );
  }
  return body.token;
}
