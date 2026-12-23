// Evidence import pipeline: parse → validate → normalise → detect conflicts.
type Verification = "verified" | "reported" | "unknown" | "na";

export const IMPORT_COLUMNS = [
  "agent",
  "identity",
  "system",
  "account_role",
  "resource",
  "action",
  "environment",
  "intended_purpose",
  "configured_permission",
  "effective_status",
  "observed_activity",
  "grant_path",
  "approval_required",
  "is_sensitive",
] as const;

export const TEMPLATE_CSV =
  IMPORT_COLUMNS.join(",") +
  "\nSupport Assistant,svc-support-assistant,Zendesk,Agent (light),Tickets,read ticket,staging,Read tickets,tickets:read,verified,120 reads,API token → role,false,false\n";

export type RowStatus = "accepted" | "review" | "rejected";

export interface NormalisedRow {
  agent: string;
  identity: string;
  system_name: string;
  account_role: string | null;
  resource: string;
  action: string;
  environment: string;
  intended_purpose: string | null;
  configured_permission: string | null;
  effective_status: Verification;
  observed_activity: string | null;
  grant_path: string | null;
  approval_required: boolean;
  is_sensitive: boolean;
}
export interface ImportResult {
  index: number;
  status: RowStatus;
  issues: string[];
  row: NormalisedRow | null;
  conflict: boolean;
}
export interface ExistingRecord {
  identity: string;
  system_name: string;
  resource: string;
  action: string;
  environment: string;
  effective_status: Verification;
}

const SECRET_KEY = /(pass(word)?|secret|token|bearer|api[_-]?key|authorization|message_body|body)$/i;
const SECRET_VALUE = /(bearer\s+[a-z0-9._-]{8,}|sk_(live|test)_|xox[abp]-|AKIA[0-9A-Z]{16}|-----BEGIN)/i;
const STATUSES: Verification[] = ["verified", "reported", "unknown", "na"];
const ALLOWED_COLUMNS = new Set<string>(IMPORT_COLUMNS);

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
const bool = (v: unknown) => ["true", "yes", "1", "y"].includes(str(v).toLowerCase());

export function processRows(raw: Record<string, unknown>[], existing: ExistingRecord[]): ImportResult[] {
  const key = (r: { identity: string; system_name: string; resource: string; action: string; environment: string }) =>
    [r.identity, r.system_name, r.resource, r.action, r.environment].map((x) => x.toLowerCase()).join("|");
  const existingMap = new Map(existing.map((e) => [key(e), e.effective_status]));
  const seen = new Map<string, Verification>();

  return raw.map((r, index) => {
    const issues: string[] = [];
    const secretCols = Object.keys(r).filter((k) => SECRET_KEY.test(k) && str(r[k]) !== "");
    const secretVals = Object.entries(r).filter(([, v]) => SECRET_VALUE.test(str(v)));
    if (secretCols.length || secretVals.length) {
      return {
        index,
        status: "rejected",
        issues: ["Row appears to contain credentials or message content; it was not stored."],
        row: null,
        conflict: false,
      };
    }
    // Only template columns are accepted; anything else is refused, not silently ignored.
    const unexpected = Object.keys(r).filter((k) => !ALLOWED_COLUMNS.has(k) && str(r[k]) !== "");
    if (unexpected.length) {
      return {
        index,
        status: "rejected",
        issues: [`Unexpected column(s) not in the template: ${unexpected.join(", ")}. The row was not stored.`],
        row: null,
        conflict: false,
      };
    }
    for (const f of ["identity", "system", "resource", "action"]) {
      if (!str(r[f])) issues.push(`Missing ${f}`);
    }
    if (issues.length) return { index, status: "rejected", issues, row: null, conflict: false };

    const rawStatus = str(r["effective_status"]).toLowerCase().replace("n/a", "na");
    let effective: Verification = STATUSES.includes(rawStatus as Verification) ? (rawStatus as Verification) : "unknown";
    if (rawStatus && !STATUSES.includes(rawStatus as Verification)) issues.push(`Unrecognised status "${rawStatus}" set to unknown`);
    const observed = str(r["observed_activity"]) || null;
    if (effective === "verified" && !observed) {
      issues.push("Marked verified without observed activity or source proof; downgraded to reported");
      effective = "reported";
    }
    const row: NormalisedRow = {
      agent: str(r["agent"]),
      identity: str(r["identity"]),
      system_name: str(r["system"]),
      account_role: str(r["account_role"]) || null,
      resource: str(r["resource"]),
      action: str(r["action"]).toLowerCase(),
      environment: (str(r["environment"]) || "staging").toLowerCase(),
      intended_purpose: str(r["intended_purpose"]) || null,
      configured_permission: str(r["configured_permission"]) || null,
      effective_status: effective,
      observed_activity: observed,
      grant_path: str(r["grant_path"]) || null,
      approval_required: bool(r["approval_required"]),
      is_sensitive: bool(r["is_sensitive"]),
    };
    const k = key(row);
    const prior = existingMap.get(k) ?? seen.get(k);
    // Importing the same record twice must not create a duplicate.
    if (prior !== undefined && prior === row.effective_status) {
      return {
        index,
        status: "rejected",
        issues: ["Duplicate of a record that already exists for this case; skipped."],
        row: null,
        conflict: false,
      };
    }
    const conflict = prior !== undefined && prior !== row.effective_status;
    if (conflict) issues.push(`Conflicts with existing record (${prior} vs ${row.effective_status})`);
    seen.set(k, row.effective_status);
    const status: RowStatus = conflict || issues.length > 0 ? "review" : "accepted";
    return { index, status, issues, row, conflict };
  });
}

export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return "sha256:" + Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
