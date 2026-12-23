import { describe, expect, it } from "vitest";
import { runRules, type AccessIn, type AgentIn, type RuleDef } from "@/lib/rules";

const rules: RuleDef[] = ["GM-01", "GM-02", "GM-03", "GM-04", "GM-05", "GM-06", "GM-07", "GM-08", "GM-09"].map((code) => ({
  code,
  version: 1,
  title: code,
  severity: "high",
  enabled: true,
}));
const agent = (o: Partial<AgentIn> = {}): AgentIn => ({
  id: "a1",
  name: "Bot",
  owner: "Ana",
  identity: "svc-bot",
  intended_actions: ["read ticket"],
  sensitive_actions: ["issue refund"],
  ...o,
});
const rec = (o: Partial<AccessIn> = {}): AccessIn => ({
  id: "r1",
  agent_id: "a1",
  evidence_id: "e1",
  identity: "svc-bot",
  system_name: "Zendesk",
  resource: "Tickets",
  action: "read ticket",
  environment: "staging",
  configured: true,
  effective_status: "verified",
  is_sensitive: false,
  conflict: false,
  ...o,
});
const evidence = [
  { id: "e1", source_system: "Zendesk", evidence_type: "activity_log", authority: "authoritative", collected_at: "2026-10-10T00:00:00Z", window_end: "2026-10-31" },
  { id: "e2", source_system: "Bot", evidence_type: "attestation", authority: "attestation", collected_at: "2026-10-10T00:00:00Z", window_end: "2026-10-10" },
];
const run = (agents: AgentIn[], access: AccessIn[], approvals = [] as Parameters<typeof runRules>[0]["approvals"]) =>
  runRules({ caseInfo: { environments: ["staging"], period_start: "2026-10-01" }, rules, agents, access, approvals, evidence }).map((f) => f.rule_code);

describe("audit rules", () => {
  it("a clean, in-purpose, evidenced record produces no findings", () => {
    expect(run([agent()], [rec()])).toEqual([]);
  });
  it("flags a missing owner", () => {
    expect(run([agent({ owner: null })], [rec()])).toContain("GM-01");
  });
  it("flags an identity shared by two agents", () => {
    expect(run([agent(), agent({ id: "a2", name: "Bot" })], [rec()])).toContain("GM-02");
  });
  it("flags actions outside the agent's purpose", () => {
    expect(run([agent()], [rec({ action: "delete user" })])).toContain("GM-03");
  });
  it("flags access outside the authorised environment", () => {
    expect(run([agent()], [rec({ environment: "production" })])).toContain("GM-04");
  });
  it("a UI-only approval on a sensitive action is not proof", () => {
    const codes = run([agent()], [rec({ action: "issue refund", is_sensitive: true })], [
      { access_record_id: "r1", evidence_id: "e1", independent: true, downstream_enforced: null, result: "reported" },
    ]);
    expect(codes).toContain("GM-05");
  });
  it("a verified, downstream-enforced approval clears GM-05", () => {
    const codes = run([agent()], [rec({ action: "issue refund", is_sensitive: true })], [
      { access_record_id: "r1", evidence_id: "e1", independent: true, downstream_enforced: true, result: "verified" },
    ]);
    expect(codes).not.toContain("GM-05");
  });
  it("flags self-approval", () => {
    const codes = run([agent()], [rec({ action: "issue refund", is_sensitive: true })], [
      { access_record_id: "r1", evidence_id: "e1", independent: false, downstream_enforced: true, result: "verified" },
    ]);
    expect(codes).toContain("GM-06");
  });
  it("flags contradictory evidence on a sensitive action", () => {
    expect(run([agent()], [rec({ action: "issue refund", is_sensitive: true, conflict: true })])).toContain("GM-09");
  });
  it("flags missing revocation owner and missing activity log", () => {
    const codes = run([agent({ name: "Other" })], [rec({ system_name: "Salesforce" })]);
    expect(codes).toContain("GM-07");
    expect(codes).toContain("GM-08");
  });
});
