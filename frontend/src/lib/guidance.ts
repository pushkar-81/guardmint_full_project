export interface Guide {
  title: string;
  why: string;
  steps: string[];
  suggestion: string;
}

export const GUIDES: Record<string, Guide> = {
  overview: {
    title: "Start with one AI workflow",
    why: "GuardMint audits what an AI agent can access, the evidence supporting that access, and whether sensitive actions have real human approval. It does not build agents or change customer permissions.",
    steps: [
      "Open a synthetic demo case to explore safely, or create a case for your organization.",
      "Follow the case tabs from scope and agents to evidence, findings and reports.",
      "Use a different person with the reviewer role for final report sign-off.",
    ],
    suggestion:
      "Begin with one support or sales agent, one environment and a short audit window—not the whole company.",
  },
  cases: {
    title: "Keep each audit in its own case",
    why: "A case keeps the scope, agents, source systems, evidence and decisions together so the report has a clear boundary.",
    steps: [
      "Choose Create audit case and select or create your organization.",
      "Name the workflow, list its agents and systems, then set dates and exclusions.",
      "Approve the scope before collecting evidence; reopen the case to continue.",
    ],
    suggestion:
      "Use a specific name such as ‘Support Assistant staging access review’, rather than ‘Company security’.",
  },
  agents: {
    title: "Identify the agent and its accountable owner",
    why: "An agent name alone cannot explain permissions. Its service account, purpose and intended actions help connect access to responsibility.",
    steps: [
      "Add the agent's name, purpose, owner, environment and service-account identity.",
      "List intended actions and sensitive actions in the agent record.",
      "Match the agent name in your evidence template to the registered name.",
    ],
    suggestion:
      "Record the identity name—not its password, token or API key. Document who can pause or revoke the agent outside GuardMint.",
  },
  systems: {
    title: "List the tools the agent uses",
    why: "Systems describe where access exists, such as Zendesk, Salesforce or AWS. Adding a system does not install software or connect a live account.",
    steps: [
      "Add each source system and the resources included in this case.",
      "Check the Integrations catalogue for demo, manual or planned availability.",
      "Have the company's authorized administrator export evidence from the source system.",
    ],
    suggestion: "Include only the tools and resources relevant to the approved workflow.",
  },
  integrations: {
    title: "Understand what ‘adding a tool’ means today",
    why: "The catalogue describes possible evidence sources. GitHub, AWS, Salesforce, Zendesk, HubSpot and Stripe have a read-only collection pipeline, but live reads wait on that tool’s own secrets. AWS, Salesforce and Zendesk demo buttons are still simulations.",
    steps: [
      "Open a tool to check its availability, read scopes and write-scope refusal rule.",
      "For a first-cut connector, choose a non-demo case and collect only after provider secrets exist.",
      "Until then, export permissions or logs from the tool and upload them in Evidence Center. Planned does not mean connected.",
    ],
    suggestion:
      "Never paste a provider secret or a ChatGPT key into GuardMint. Live collectors stay read-only and administrator-authorized.",
  },
  evidence: {
    title: "Upload, validate and normalize evidence",
    why: "Evidence supports the audit. Structured CSV/JSON rows become comparable access records; PDF and image files are supporting documents, not automatically extracted access maps.",
    steps: [
      "Select the right case, download Import template and prepare a sanitized CSV or JSON array.",
      "Upload evidence with a title, source, type and time window; choose Validate.",
      "Inspect accepted, review-needed and rejected rows. Correct problems in the source, then Accept and store.",
    ],
    suggestion:
      "Remove credentials and personal message content before uploading, including from rejected rows in the original file. Format checks are not proof that the source is accurate.",
  },
  access: {
    title: "Compare intended, configured and effective access",
    why: "What an agent should do, what its permissions allow, and what is evidenced are different questions. Unknown and disputed records are important audit results.",
    steps: [
      "Select a case and inspect each identity, system, resource, action and environment.",
      "Follow the grant path and linked evidence; resolve discrepancies with a fresh source export.",
      "Document sensitive actions and their approval controls in the case's Approvals tab.",
    ],
    suggestion:
      "Do not label access verified merely because a role grants it. Obtain authoritative evidence and check its date and provenance.",
  },
  approvals: {
    title: "Check approval inside the source system",
    why: "A prompt asking an AI agent to seek permission is not proof of enforced approval. Sensitive actions need evidence that the downstream system requires an independent human.",
    steps: [
      "Add the sensitive action, requester and approver.",
      "Record independence, downstream enforcement, possible bypasses and the evidence.",
      "Use Unknown when proof is missing; collect configuration and activity records to verify.",
    ],
    suggestion:
      "Keep downstream action approvals separate from report sign-off. GuardMint records and audits these controls; it does not enforce them in customer tools.",
  },
  findings: {
    title: "Run rules, then make evidence-based decisions",
    why: "Versioned deterministic rules propose findings on ownership, permissions, environments, approvals and evidence gaps. A proposed finding is not a final conclusion.",
    steps: [
      "Run the audit rules after the agent, access and approval records are populated.",
      "Inspect each finding's reasoning, evidence, confidence and recommended action.",
      "A reviewer records a decision; resolve all proposed critical/high findings before report sign-off.",
    ],
    suggestion:
      "Investigate unknowns instead of dismissing them. Rerunning rules retains reviewer decisions for matching findings.",
  },
  reports: {
    title: "Freeze a reviewed report before exporting",
    why: "A report revision captures the case data at drafting time. Independent sign-off separates evidence collection from the leadership decision.",
    steps: [
      "An operator drafts New revision from current data after reviewing the findings.",
      "A different person with the organization reviewer role chooses Proceed, Proceed with Conditions or Hold and signs off.",
      "Export the approved PDF or access-register CSV; new evidence requires a new revision.",
    ],
    suggestion:
      "In Settings → Team & roles, an administrator can grant reviewer access to another signed-up person. The case operator cannot approve their own report.",
  },
  remediation: {
    title: "Track the follow-up—not automatic fixes",
    why: "Recommendations only reduce risk when the company implements them and provides fresh evidence. GuardMint remains audit-only.",
    steps: [
      "Record an owner, corrective action, due date and recheck method.",
      "Have the company's team apply changes in its own systems.",
      "Collect recheck evidence and ask a reviewer to close the item when supported.",
    ],
    suggestion:
      "Use a measurable recheck, such as a fresh export showing a removed grant, rather than ‘security improved’.",
  },
  history: {
    title: "Keep an accountable decision trail",
    why: "Audit History records important case, evidence, review and export activity so the team can reconstruct how a decision was reached.",
    steps: [
      "Select the relevant case, or use the global history to inspect permitted activity.",
      "Compare timestamps and summaries with the evidence and report revision.",
      "Use the trail when handing the audit to a reviewer or explaining an export.",
    ],
    suggestion:
      "The history is append-only. It is not a complete copy of customer-system activity logs; upload those separately as evidence.",
  },
  settings: {
    title: "Give the right people the right responsibility",
    why: "Organization roles determine who may operate, review or administer audits. The database enforces access; hiding buttons is not the security boundary.",
    steps: [
      "Select the intended organization before changing its settings.",
      "In Team & roles, an administrator grants operator, reviewer or viewer roles to signed-up people.",
      "Review audit rules and retention details. Notification preferences currently last only for the session; email notifications are not configured.",
    ],
    suggestion:
      "Assign a separate reviewer before the audit starts. Retention dates are recorded deadlines, not a promise of automatic deletion.",
  },
  profile: {
    title: "Make your review identity recognizable",
    why: "Your name helps colleagues identify the person responsible for audit decisions and report sign-off.",
    steps: [
      "Check your name and job title.",
      "Save changes to your profile.",
      "Ask an organization administrator for the audit role you need.",
    ],
    suggestion: "Changing your profile does not change your organization permissions.",
  },
};

export const WIZARD_GUIDES: Guide[] = [
  {
    title: "1. Organization and audit owner",
    why: "Company records need a clear organization and audit boundary.",
    steps: [
      "Select your company or create a new organization.",
      "Give the case a workflow-specific title and name its audit owner.",
    ],
    suggestion:
      "Use your company's workspace for real evidence; the demo organization contains shared synthetic data.",
  },
  { ...(GUIDES["agents"] as Guide), title: "2. AI agents" },
  { ...(GUIDES["systems"] as Guide), title: "3. Source systems" },
  {
    title: "4. Scope and exclusions",
    why: "The final decision is meaningful only for the dates, environments and resources actually reviewed.",
    steps: [
      "Choose staging and/or production and set the audit window.",
      "List excluded systems and operations, required approvals and an evidence retention deadline.",
    ],
    suggestion:
      "Start with staging if you are learning. Record limitations explicitly rather than implying the whole company is covered.",
  },
  {
    title: "5. Evidence collection method",
    why: "The method describes how evidence enters the case. A selection here does not activate a live integration.",
    steps: [
      "Choose manual upload for real company evidence today.",
      "Prepare sanitized exports from your company's tools using the template after creating the case.",
    ],
    suggestion:
      "API/OAuth and combined methods describe the intended workflow; current provider connection tests are demo-only.",
  },
  {
    title: "6. Review and approve scope",
    why: "Scope approval records what the operator agrees to inspect. It is different from independent reviewer approval of the final report.",
    steps: [
      "Check organization, agents, systems, environments, dates and exclusions.",
      "Approve scope & create case, then continue with evidence in the saved case.",
    ],
    suggestion: "Plan for a second person with reviewer access before reaching the Reports tab.",
  },
];

export function guideKey(path: string, tab?: string): string | null {
  if (path === "/app/cases/new" || path.startsWith("/app/presentation")) return null;
  if (path.startsWith("/app/cases/")) return tab && GUIDES[tab] ? tab : "overview";
  if (path === "/app") return "overview";
  const section = path.split("/")[2] ?? "";
  return GUIDES[section] ? section : null;
}
