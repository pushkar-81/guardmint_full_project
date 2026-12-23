import { describe, expect, it } from "vitest";
import { processRows } from "@/lib/importer";

const base = { identity: "svc", system: "Zendesk", resource: "Tickets", action: "Read Ticket", environment: "Staging", effective_status: "verified", observed_activity: "10 reads" };

describe("evidence import", () => {
  it("accepts and normalises a complete row", () => {
    const [r] = processRows([base], []);
    expect(r?.status).toBe("accepted");
    expect(r?.row?.action).toBe("read ticket");
    expect(r?.row?.environment).toBe("staging");
  });
  it("rejects rows missing required fields", () => {
    expect(processRows([{ ...base, action: "" }], [])[0]?.status).toBe("rejected");
  });
  it("rejects rows carrying credentials", () => {
    expect(processRows([{ ...base, api_token: "abc123" }], [])[0]?.status).toBe("rejected");
    expect(processRows([{ ...base, grant_path: "Bearer abcdefghijkl" }], [])[0]?.status).toBe("rejected");
  });
  it("never accepts verified without observed proof", () => {
    const [r] = processRows([{ ...base, observed_activity: "" }], []);
    expect(r?.row?.effective_status).toBe("reported");
    expect(r?.status).toBe("review");
  });
  it("sends conflicting records to review", () => {
    const [r] = processRows([base], [
      { identity: "svc", system_name: "Zendesk", resource: "Tickets", action: "read ticket", environment: "staging", effective_status: "unknown" },
    ]);
    expect(r?.conflict).toBe(true);
    expect(r?.status).toBe("review");
  });
  it("refuses columns that are not in the template", () => {
    const [r] = processRows([{ ...base, notes: "free text" }], []);
    expect(r?.status).toBe("rejected");
    expect(r?.issues[0]).toMatch(/Unexpected column/);
  });
  it("ignores empty extra columns", () => {
    expect(processRows([{ ...base, notes: "" }], [])[0]?.status).toBe("accepted");
  });
  it("skips a record that already exists with the same status (idempotent import)", () => {
    const existing = [{ identity: "svc", system_name: "Zendesk", resource: "Tickets", action: "read ticket", environment: "staging", effective_status: "verified" as const }];
    expect(processRows([base], existing)[0]?.status).toBe("rejected");
  });
  it("skips a duplicate row inside the same file", () => {
    const out = processRows([base, base], []);
    expect(out[0]?.status).toBe("accepted");
    expect(out[1]?.status).toBe("rejected");
  });
});
