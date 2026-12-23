// Deterministic audit rules engine. Rules propose findings; reviewers decide.
export type Verification = "verified" | "reported" | "unknown" | "na";
export type Severity = "critical" | "high" | "medium" | "low";

export interface RuleDef {
  code: string;
  version: number;
  title: string;
  severity: Severity;
  enabled: boolean;
}
export interface AgentIn {
  id: string;
  name: string;
  owner: string | null;
  identity: string | null;
  intended_actions: string[];
  sensitive_actions: string[];
}
export interface AccessIn {
  id: string;
  agent_id: string | null;
  evidence_id: string | null;
  identity: string;
  system_name: string;
  resource: string;
  action: string;
  environment: string;
  configured: boolean;
  effective_status: Verification;
  is_sensitive: boolean;
  conflict: boolean;
}
export interface ApprovalIn {
  access_record_id: string | null;
  evidence_id: string | null;
  independent: boolean | null;
  downstream_enforced: boolean | null;
  result: Verification;
}
export interface EvidenceIn {
  id: string;
  source_system: string;
  evidence_type: string;
  authority: string;
  collected_at: string;
  window_end: string | null;
}
export interface CaseIn {
  environments: string[];
  period_start: string | null;
}
export interface ProposedFinding {
  rule_code: string;
  rule_version: number;
  title: string;
  description: string;
  severity: Severity;
  confidence: "high" | "medium" | "low";
  evidence_status: Verification;
  evidence_ids: string[];
  reasoning: string;
  business_impact: string;
  recommendation: string;
  recheck_method: string;
  agent_id: string | null;
  identity: string | null;
  system_name: string | null;
  resource: string | null;
  action: string | null;
  fingerprint: string;
}

const norm = (s: string) => s.trim().toLowerCase();

export function isStale(ev: EvidenceIn | undefined, c: CaseIn): boolean {
  if (!ev) return true;
  if (!c.period_start) return false;
  const end = ev.window_end ?? ev.collected_at.slice(0, 10);
  return end < c.period_start;
}

export function runRules(input: {
  caseInfo: CaseIn;
  rules: RuleDef[];
  agents: AgentIn[];
  access: AccessIn[];
  approvals: ApprovalIn[];
  evidence: EvidenceIn[];
}): ProposedFinding[] {
  const { caseInfo, agents, access, approvals, evidence } = input;
  const rule = (code: string) => input.rules.find((r) => r.code === code && r.enabled);
  const evById = new Map(evidence.map((e) => [e.id, e]));
  const agentById = new Map(agents.map((a) => [a.id, a]));
  const out: ProposedFinding[] = [];
  const confidenceFor = (ids: (string | null)[]): ProposedFinding["confidence"] => {
    const evs = ids.map((i) => (i ? evById.get(i) : undefined));
    if (evs.length === 0 || evs.some((e) => !e)) return "low";
    return evs.every((e) => e?.authority === "authoritative") ? "high" : "medium";
  };
  const push = (code: string, f: Omit<ProposedFinding, "rule_code" | "rule_version" | "severity"> & { severity?: Severity }) => {
    const r = rule(code);
    if (!r) return;
    out.push({ ...f, rule_code: r.code, rule_version: r.version, severity: f.severity ?? r.severity });
  };

  // GM-01 owner missing
  for (const a of agents) {
    if (!a.owner || !a.owner.trim()) {
      push("GM-01", {
        title: `No accountable owner for ${a.name}`,
        description: `The agent registry lists no owner for ${a.name}${a.identity ? ` or its identity ${a.identity}` : ""}.`,
        confidence: "high",
        evidence_status: "verified",
        evidence_ids: [],
        reasoning: "Owner field is empty in the agent registry for this case.",
        business_impact: "Nobody is accountable for the agent's access, changes or incidents.",
        recommendation: "Name a business owner and a technical owner for the agent and its identity.",
        recheck_method: "Registry shows a named owner, supported by owner attestation.",
        agent_id: a.id,
        identity: a.identity,
        system_name: null,
        resource: null,
        action: null,
        fingerprint: `GM-01:${a.id}`,
      });
    }
  }

  // GM-02 shared identity
  const byIdentity = new Map<string, AgentIn[]>();
  for (const a of agents) {
    if (!a.identity) continue;
    const k = norm(a.identity);
    byIdentity.set(k, [...(byIdentity.get(k) ?? []), a]);
  }
  for (const [identity, list] of byIdentity) {
    if (list.length > 1) {
      push("GM-02", {
        title: `Identity ${identity} is shared by ${list.length} agents`,
        description: `${list.map((a) => a.name).join(", ")} authenticate as the same identity.`,
        confidence: "high",
        evidence_status: "verified",
        evidence_ids: [],
        reasoning: "Multiple registered agents reference the same identity.",
        business_impact: "Actions cannot be attributed to a single agent; revoking one revokes all.",
        recommendation: "Issue a dedicated identity per agent with only that agent's permissions.",
        recheck_method: "Identity inventory shows one identity per agent.",
        agent_id: null,
        identity,
        system_name: null,
        resource: null,
        action: null,
        fingerprint: `GM-02:${identity}`,
      });
    }
  }

  for (const r of access) {
    const agent = r.agent_id ? agentById.get(r.agent_id) : undefined;
    const ids = r.evidence_id ? [r.evidence_id] : [];
    const base = {
      agent_id: r.agent_id,
      identity: r.identity,
      system_name: r.system_name,
      resource: r.resource,
      action: r.action,
      evidence_ids: ids,
    };
    const sensitive = r.is_sensitive || (agent?.sensitive_actions.map(norm).includes(norm(r.action)) ?? false);

    // GM-03 exceeds purpose
    if (agent && r.configured) {
      const allowed = new Set([...agent.intended_actions, ...agent.sensitive_actions].map(norm));
      if (!allowed.has(norm(r.action))) {
        push("GM-03", {
          ...base,
          severity: sensitive ? "high" : "medium",
          title: `${agent.name} can "${r.action}" on ${r.system_name} ${r.resource}`,
          description: "Configured access includes an action outside the agent's declared purpose.",
          confidence: confidenceFor(ids),
          evidence_status: r.effective_status,
          reasoning: `"${r.action}" is not in the agent's intended or sensitive actions.`,
          business_impact: "Excess permissions widen the impact of a compromised or misbehaving agent.",
          recommendation: "Remove the permission or document why the agent needs it.",
          recheck_method: "Fresh permission export no longer shows this action.",
          fingerprint: `GM-03:${r.id}`,
        });
      }
    }

    // GM-04 environment
    if (caseInfo.environments.length > 0 && !caseInfo.environments.map(norm).includes(norm(r.environment))) {
      push("GM-04", {
        ...base,
        title: `Access in unauthorised environment: ${r.environment}`,
        description: `${r.identity} has ${r.action} on ${r.system_name} in ${r.environment}, outside the approved scope.`,
        confidence: confidenceFor(ids),
        evidence_status: r.effective_status,
        reasoning: `Case environments are ${caseInfo.environments.join(", ")}.`,
        business_impact: "Access in unreviewed environments is not covered by this audit's controls.",
        recommendation: "Remove the access or bring the environment into scope.",
        recheck_method: "Permission export scoped to the environment shows no grant.",
        fingerprint: `GM-04:${r.id}`,
      });
    }

    if (sensitive) {
      const ap = approvals.find((a) => a.access_record_id === r.id);
      // GM-05 no verified downstream approval
      if (!ap || ap.result !== "verified" || ap.downstream_enforced !== true) {
        push("GM-05", {
          ...base,
          evidence_ids: [...ids, ...(ap?.evidence_id ? [ap.evidence_id] : [])],
          title: `"${r.action}" has no verified downstream approval`,
          description: `Sensitive action on ${r.system_name} ${r.resource} lacks evidence of a human approval enforced by the downstream system.`,
          confidence: ap ? confidenceFor([ap.evidence_id]) : "low",
          evidence_status: ap?.result ?? "unknown",
          reasoning: !ap
            ? "No approval control is documented for this action."
            : ap.downstream_enforced !== true
              ? "Approval is not evidenced as enforced downstream; a prompt or UI checkbox is not proof."
              : "Approval control evidence is not verified.",
          business_impact: "The agent may perform a high-impact action without genuine human sign-off.",
          recommendation: "Enforce approval in the downstream system (e.g. approval step in the refund service) and log approver identity.",
          recheck_method: "Downstream config and audit records show an independent approver for each action.",
          fingerprint: `GM-05:${r.id}`,
        });
      }
      // GM-06 same principal
      if (ap && ap.independent === false) {
        push("GM-06", {
          ...base,
          title: `Requester can approve their own "${r.action}"`,
          description: "The same principal both requests and approves this sensitive action.",
          confidence: confidenceFor([ap.evidence_id]),
          evidence_status: "verified",
          reasoning: "Approval control records requester and approver as not independent.",
          business_impact: "Self-approval defeats the purpose of the control.",
          recommendation: "Require an approver distinct from the requesting agent or its identity.",
          recheck_method: "Approval records show distinct requester and approver identities.",
          fingerprint: `GM-06:${r.id}`,
        });
      }
      // GM-09 evidence incomplete or contradictory
      const ev = r.evidence_id ? evById.get(r.evidence_id) : undefined;
      if (r.conflict || r.effective_status === "unknown" || r.effective_status === "reported" || isStale(ev, caseInfo)) {
        push("GM-09", {
          ...base,
          title: `Evidence for "${r.action}" is incomplete or contradictory`,
          description: `Effective access for ${r.action} on ${r.system_name} cannot be verified from current evidence.`,
          confidence: "low",
          evidence_status: "unknown",
          reasoning: [
            r.conflict ? "sources disagree" : null,
            r.effective_status !== "verified" ? `effective status is ${r.effective_status}` : null,
            isStale(ev, caseInfo) ? "evidence is missing or predates the audit window" : null,
          ]
            .filter(Boolean)
            .join("; "),
          business_impact: "Leadership cannot rely on this permission's status for decisions.",
          recommendation: "Collect an authoritative, current export from the source system.",
          recheck_method: "Authoritative evidence within the audit window confirms effective access.",
          fingerprint: `GM-09:${r.id}`,
        });
      }
    }
  }

  // GM-07 revocation owner, GM-08 accountability
  for (const a of agents) {
    const hasAttestation = evidence.some(
      (e) => e.evidence_type === "attestation" && norm(e.source_system) === norm(a.name),
    );
    if (!hasAttestation) {
      push("GM-07", {
        title: `No verified revocation or pause owner for ${a.name}`,
        description: "No evidence shows who can revoke or pause this agent.",
        confidence: "medium",
        evidence_status: "unknown",
        evidence_ids: [],
        reasoning: "No attestation evidence names a revocation owner for this agent.",
        business_impact: "In an incident, nobody may be able to stop the agent quickly.",
        recommendation: "Document and test a kill-switch with a named owner.",
        recheck_method: "Owner attestation plus a recorded pause test.",
        agent_id: a.id,
        identity: a.identity,
        system_name: null,
        resource: null,
        action: null,
        fingerprint: `GM-07:${a.id}`,
      });
    }
  }
  const systems = new Set(access.map((r) => r.system_name));
  for (const s of systems) {
    const hasLog = evidence.some((e) => e.evidence_type === "activity_log" && norm(e.source_system) === norm(s));
    if (!hasLog) {
      push("GM-08", {
        title: `No usable activity record for ${s}`,
        description: `No activity log evidence lets actions on ${s} be attributed to an agent.`,
        confidence: "medium",
        evidence_status: "unknown",
        evidence_ids: [],
        reasoning: "No activity_log evidence exists for this system.",
        business_impact: "Agent actions cannot be reconstructed after an incident.",
        recommendation: "Export the system's audit log for the agent identity.",
        recheck_method: "Activity log within the window attributes actions to the agent identity.",
        agent_id: null,
        identity: null,
        system_name: s,
        resource: null,
        action: null,
        fingerprint: `GM-08:${norm(s)}`,
      });
    }
  }
  return out;
}

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];
