// Builds a frozen report snapshot and renders it to PDF (browser only; jspdf is imported lazily).
import type { AccessRecord, Agent, ApprovalControl, AuditCase, Evidence, Finding, Remediation, SystemRow } from "./db";

export interface Snapshot {
  generated_at: string;
  org_name: string;
  case: Pick<AuditCase, "title" | "environments" | "period_start" | "period_end" | "excluded_systems" | "excluded_operations" | "approval_requirements" | "audit_owner">;
  agents: Pick<Agent, "name" | "purpose" | "owner" | "identity" | "environment">[];
  systems: Pick<SystemRow, "name" | "category" | "resources_included">[];
  access: Pick<AccessRecord, "identity" | "system_name" | "account_role" | "resource" | "action" | "environment" | "effective_status" | "grant_path" | "observed_activity" | "is_sensitive" | "conflict">[];
  approvals: Pick<ApprovalControl, "action" | "requester" | "approver" | "independent" | "downstream_enforced" | "bypass_possible" | "result" | "notes">[];
  findings: Pick<Finding, "title" | "severity" | "confidence" | "evidence_status" | "status" | "rule_code" | "rule_version" | "recommendation" | "proposed_owner" | "due_date" | "recheck_method" | "business_impact">[];
  evidence_count: number;
  unknowns: string[];
  remediation: Pick<Remediation, "owner" | "corrective_action" | "target_date" | "status">[];
}

export function buildSnapshot(d: {
  orgName: string; c: AuditCase; agents: Agent[]; systems: SystemRow[]; access: AccessRecord[]; approvals: ApprovalControl[]; findings: Finding[]; evidence: Evidence[]; remediation: Remediation[];
}): Snapshot {
  const unknowns = [
    ...d.access.filter((r) => r.effective_status === "unknown").map((r) => `Effective access unknown: ${r.action} on ${r.system_name} ${r.resource} (${r.environment})`),
    ...d.access.filter((r) => r.conflict).map((r) => `Contradictory evidence: ${r.action} on ${r.system_name}`),
    ...d.approvals.filter((a) => a.result === "unknown").map((a) => `Approval control unverified: ${a.action}`),
    ...d.evidence.filter((e) => e.processing_status !== "accepted").map((e) => `Evidence pending review: ${e.title}`),
  ];
  return {
    generated_at: new Date().toISOString(),
    org_name: d.orgName,
    case: { title: d.c.title, environments: d.c.environments, period_start: d.c.period_start, period_end: d.c.period_end, excluded_systems: d.c.excluded_systems, excluded_operations: d.c.excluded_operations, approval_requirements: d.c.approval_requirements, audit_owner: d.c.audit_owner },
    agents: d.agents.map(({ name, purpose, owner, identity, environment }) => ({ name, purpose, owner, identity, environment })),
    systems: d.systems.map(({ name, category, resources_included }) => ({ name, category, resources_included })),
    access: d.access.map(({ identity, system_name, account_role, resource, action, environment, effective_status, grant_path, observed_activity, is_sensitive, conflict }) => ({ identity, system_name, account_role, resource, action, environment, effective_status, grant_path, observed_activity, is_sensitive, conflict })),
    approvals: d.approvals.map(({ action, requester, approver, independent, downstream_enforced, bypass_possible, result, notes }) => ({ action, requester, approver, independent, downstream_enforced, bypass_possible, result, notes })),
    findings: d.findings.filter((f) => f.status !== "rejected").map(({ title, severity, confidence, evidence_status, status, rule_code, rule_version, recommendation, proposed_owner, due_date, recheck_method, business_impact }) => ({ title, severity, confidence, evidence_status, status, rule_code, rule_version, recommendation, proposed_owner, due_date, recheck_method, business_impact })),
    evidence_count: d.evidence.length,
    unknowns,
    remediation: d.remediation.map(({ owner, corrective_action, target_date, status }) => ({ owner, corrective_action, target_date, status })),
  };
}

const DECISION: Record<string, string> = { proceed: "Proceed", conditions: "Proceed with Conditions", hold: "Hold" };
export const decisionLabel = (d: string | null) => (d ? DECISION[d] ?? d : "—");

export async function exportPdf(s: Snapshot, meta: { revision: number; decision: string | null; rationale: string | null; approvedBy: string; approvedAt: string | null; isDemo: boolean }) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const navy: [number, number, number] = [15, 26, 46];
  const mint: [number, number, number] = [47, 191, 155];
  let y = 0;
  const h = (t: string) => {
    if (y > 720) { doc.addPage(); y = 50; }
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...navy); doc.text(t, 40, y); y += 16;
    doc.setDrawColor(...mint); doc.line(40, y - 10, 80, y - 10); y += 4;
  };
  const p = (t: string) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(40, 40, 50);
    const lines = doc.splitTextToSize(t, W - 80) as string[];
    for (const l of lines) { if (y > 790) { doc.addPage(); y = 50; } doc.text(l, 40, y); y += 13; }
    y += 4;
  };
  const table = (head: string[], body: (string | null | undefined)[][]) => {
    autoTable(doc, { startY: y, head: [head], body: body.map((r) => r.map((x) => x ?? "—")), margin: { left: 40, right: 40 }, styles: { fontSize: 8, cellPadding: 4 }, headStyles: { fillColor: navy } });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  };

  // 1. Cover
  doc.setFillColor(...navy); doc.rect(0, 0, W, 300, "F");
  doc.setTextColor(...mint); doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text("GUARDMINT · AI ACCESS AUDIT", 40, 70);
  doc.setTextColor(255, 255, 255); doc.setFontSize(26); doc.text(doc.splitTextToSize(s.case.title, W - 80) as string[], 40, 120);
  doc.setFontSize(12); doc.setFont("helvetica", "normal");
  doc.text(`${s.org_name} · Revision ${meta.revision}`, 40, 200);
  doc.text(`Audit window: ${s.case.period_start ?? "—"} to ${s.case.period_end ?? "—"}`, 40, 220);
  doc.text(`Leadership decision: ${decisionLabel(meta.decision)}`, 40, 250);
  if (meta.isDemo) { doc.setTextColor(250, 200, 80); doc.text("DEMO REPORT — SYNTHETIC DATA", 40, 280); }
  y = 340;
  p("This report covers only the reviewed workflow and evidence listed in its scope. It is not a certification and does not guarantee that all risks have been identified. GuardMint inspected and reported only; no permissions were changed.");

  const counts = (sv: string) => s.findings.filter((f) => f.severity === sv).length;
  h("2. Executive summary");
  p(`${s.agents.length} agent(s) across ${s.systems.length} system(s) were reviewed using ${s.evidence_count} evidence item(s). ${s.findings.length} finding(s): ${counts("critical")} critical, ${counts("high")} high, ${counts("medium")} medium, ${counts("low")} low. ${s.unknowns.length} evidence limitation(s) remain.`);
  p(`Decision: ${decisionLabel(meta.decision)}. ${meta.rationale ?? ""}`);
  h("3. Audit scope");
  p(`Environments: ${s.case.environments.join(", ") || "—"}. Excluded systems: ${s.case.excluded_systems ?? "none"}. Excluded operations: ${s.case.excluded_operations ?? "none"}. Approval requirements: ${s.case.approval_requirements ?? "—"}.`);
  h("4. Agents reviewed"); table(["Agent", "Purpose", "Owner", "Identity", "Env"], s.agents.map((a) => [a.name, a.purpose, a.owner ?? "MISSING", a.identity, a.environment]));
  h("5. Systems reviewed"); table(["System", "Category", "Resources"], s.systems.map((x) => [x.name, x.category, x.resources_included]));
  h("6. Access map"); table(["Identity", "System / role", "Resource", "Action", "Env", "Effective", "Grant path"], s.access.map((r) => [r.identity, `${r.system_name} / ${r.account_role ?? "—"}`, r.resource, r.action, r.environment, r.conflict ? `${r.effective_status} (disputed)` : r.effective_status, r.grant_path]));
  const tri = (v: boolean | null) => (v === null ? "Unknown" : v ? "Yes" : "No");
  h("7. Approval verification"); table(["Action", "Requester", "Approver", "Independent", "Downstream", "Bypass", "Result"], s.approvals.map((a) => [a.action, a.requester, a.approver, tri(a.independent), tri(a.downstream_enforced), tri(a.bypass_possible), a.result]));
  h("8. Findings summary"); table(["Severity", "Finding", "Rule", "Confidence", "Evidence", "Review"], s.findings.map((f) => [f.severity, f.title, `${f.rule_code} v${f.rule_version}`, f.confidence, f.evidence_status, f.status]));
  h("9. Critical and high-risk findings");
  for (const f of s.findings.filter((x) => x.severity === "critical" || x.severity === "high")) p(`• [${f.severity.toUpperCase()}] ${f.title} — ${f.business_impact ?? ""}`);
  h("10. Evidence limitations and unknowns"); if (s.unknowns.length) for (const u of s.unknowns) p(`• ${u}`); else p("None recorded.");
  h("11–13. Recommended actions, proposed owners and recheck criteria"); table(["Finding", "Recommendation", "Owner", "Due", "Recheck"], s.findings.map((f) => [f.title, f.recommendation, f.proposed_owner, f.due_date, f.recheck_method]));
  h("14. Leadership decision"); p(`${decisionLabel(meta.decision)} — applies only to the reviewed workflow and evidence. ${meta.rationale ?? ""}`);
  h("15. Reviewer sign-off"); p(`Approved by ${meta.approvedBy} on ${meta.approvedAt ? new Date(meta.approvedAt).toLocaleString() : "—"}. Revision ${meta.revision} is frozen; new evidence creates a new revision.`);

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(140); doc.text(`GuardMint · ${s.case.title} · Rev ${meta.revision} · Page ${i}/${pages}`, 40, 820); }
  doc.save(`guardmint-${s.case.title.replace(/\W+/g, "-").toLowerCase()}-rev${meta.revision}.pdf`);
}

export function exportAccessRegister(s: Snapshot, revision: number) {
  const cols = ["identity", "system_name", "account_role", "resource", "action", "environment", "effective_status", "grant_path", "observed_activity", "is_sensitive", "conflict"] as const;
  const esc = (v: unknown) => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; };
  const csv = [cols.join(","), ...s.access.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = `access-register-rev${revision}.csv`; a.click(); URL.revokeObjectURL(url);
}
