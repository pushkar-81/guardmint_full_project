export interface ProductSlide {
  eyebrow: string;
  title: string;
  summary: string;
  columns: { title: string; body: string }[];
  takeaway: string;
  source?: string;
}

export const PRODUCT_SLIDES: ProductSlide[] = [
  { eyebrow: 'PRODUCT BRIEF · 01 DEC 2026', title: 'GuardMint', summary: 'An evidence-first audit workbench for AI-agent access.', columns: [
    { title: 'Know the access', body: 'Connect the agent to its identity, systems, resources and permitted actions.' },
    { title: 'Verify the controls', body: 'Review evidence of independent approval for sensitive actions.' },
    { title: 'Decide with evidence', body: 'An independent reviewer signs a frozen report revision.' },
  ], takeaway: 'Audit-only: GuardMint does not change permissions, block agents or execute remediation.' },
  { eyebrow: 'COMPANY ONBOARDING', title: 'How a company adds its tools', summary: 'Register the source system, then bring its evidence into a scoped case.', columns: [
    { title: '1 · Register', body: 'Create an organization and case. Add AI agents, identities and systems such as AWS or Zendesk.' },
    { title: '2 · Export', body: 'The company administrator exports permissions and logs. Remove secrets and sensitive content.' },
    { title: '3 · Import', body: 'Upload a template-based CSV/JSON. Validate rows and store the resulting access records.' },
  ], takeaway: 'Today: no live provider connections. AWS, Salesforce and Zendesk tests are simulations.' },
  { eyebrow: 'AUDIT WORKFLOW', title: 'From scope to a signed decision', summary: 'One case links evidence, analysis, reviewer decisions and the final report.', columns: [
    { title: 'Define & collect', body: 'Approve scope → register agents and systems → upload and validate evidence.' },
    { title: 'Analyze & review', body: 'Normalize access → document approvals → run deterministic rules → review findings.' },
    { title: 'Approve & follow up', body: 'Draft revision → independent sign-off → export PDF/CSV → track customer-owned fixes.' },
  ], takeaway: 'New evidence after approval belongs in a new report revision—not an edited approved report.' },
  { eyebrow: 'HUMAN ACCOUNTABILITY', title: 'Three different approvals', summary: 'Do not confuse scoping, downstream controls and report sign-off.', columns: [
    { title: 'Scope approval', body: 'The case operator agrees which workflow, dates and environments will be audited.' },
    { title: 'Action approval', body: 'The customer system must enforce human approval for sensitive actions. GuardMint audits proof.' },
    { title: 'Report approval', body: 'A different organization reviewer makes the leadership decision and freezes the report.' },
  ], takeaway: 'Proceed / Proceed with Conditions / Hold applies only to the reviewed workflow and evidence.' },
  { eyebrow: 'CURRENT PRODUCT', title: 'Built today. Not yet live.', summary: 'The audit workflow exists; enterprise readiness still needs work.', columns: [
    { title: 'Implemented', body: 'Sign-in, organizations, cases, evidence storage, access mapping, nine rule types, reviews and PDF/CSV exports.' },
    { title: 'Limited today', body: 'Manual collection; documents are not auto-extracted. Notifications are session-only; no email delivery.' },
    { title: 'Not implemented', body: 'Live connectors, automatic discovery, runtime protection or automatic retention deletion.' },
  ], takeaway: 'An interactive audit application is not yet a validated enterprise security platform.' },
  { eyebrow: 'PRODUCT TRADE-OFFS', title: 'Useful structure. Honest limits.', summary: 'The strongest value is a repeatable, accountable access review—not autonomous protection.', columns: [
    { title: 'Advantages', body: 'Clear scope, linked evidence, visible unknowns, repeatable rules and separate reviewer responsibility.' },
    { title: 'Disadvantages', body: 'Manual exports take effort. Missing or stale evidence can produce misleading conclusions.' },
    { title: 'Trust gaps to close', body: 'Improve original-file sanitization, import completeness, report integrity and independent security assurance.' },
  ], takeaway: 'A file hash proves file identity—not that its contents are correct, complete or safe.' },
  { eyebrow: 'MARKET SIGNAL', title: 'The problem is real', summary: 'AI adoption creates more identities, tools and high-impact actions to review.', columns: [
    { title: '62% · Historical survey', body: 'McKinsey’s November 2025 respondents reported at least experimenting with AI agents.' },
    { title: 'Security pressure', body: 'OWASP describes tool abuse, privilege escalation and high-impact actions without oversight.' },
    { title: 'Buyer question', body: 'Can an AI agent reach sensitive systems, and can the team prove its controls before launch?' },
  ], takeaway: 'Market interest is not proof of willingness to pay for GuardMint.', source: 'McKinsey State of AI 2025; OWASP AI Agent Security Cheat Sheet. Links on final slide.' },
  { eyebrow: 'COMPETITIVE POSITION', title: 'Do not compete on breadth', summary: 'Position as a focused access-audit layer that complements existing security systems.', columns: [
    { title: 'Noma', body: 'Advertises agent discovery, governance and runtime behavior controls; much broader than this build.' },
    { title: 'SailPoint', body: 'Advertises agent/NHI discovery, ownership mapping and identity governance.' },
    { title: 'GuardMint wedge', body: 'A reviewer-led, pre-launch access assessment for a specific AI workflow and its evidence.' },
  ], takeaway: 'Vendor capabilities are marketing claims reviewed on 1 Dec 2026, not independently tested.', source: 'Noma agentic identity; SailPoint Agentic Fabric. Links on final slide.' },
  { eyebrow: 'PROPOSED ADDITIONS', title: 'Build depth before a big catalogue', summary: 'Prioritize the trust and evidence gaps that block real pilots.', columns: [
    { title: 'First · Trust', body: 'Sanitize original files, flag oversized imports, improve evidence provenance and report consistency.' },
    { title: 'Next · Collection', body: 'One genuinely read-only AWS collector with consent, pagination, freshness and clear failures.' },
    { title: 'Then · Repeatability', body: 'Revision comparison, recheck scheduling, reviewer assignment and validated framework mappings.' },
  ], takeaway: 'These are recommendations—not features implemented by this request.' },
  { eyebrow: 'GO-TO-MARKET HYPOTHESIS', title: 'Sell one clear outcome', summary: 'Start with teams preparing to launch an AI agent into customer-support or sales systems.', columns: [
    { title: 'Buyer & trigger', body: 'Security lead or platform owner facing a production launch, access expansion or internal review.' },
    { title: 'Offer & channel', body: 'A scoped access assessment; reach buyers through security consultancies and AI implementation partners.' },
    { title: 'Validate payment', body: 'Use paid, hands-on pilots. Test per-assessment and recurring recheck models before setting prices.' },
  ], takeaway: 'Avoid a free catalogue-only product that attracts curiosity but no repeat audit demand.' },
  { eyebrow: 'PROPOSED 90-DAY VALIDATION', title: 'Make growth measurable', summary: 'Suggested experiment targets, not traction already achieved.', columns: [
    { title: 'Days 1–30', body: 'Interview 10 target buyers. Confirm who owns the problem and what triggers a paid review.' },
    { title: 'Days 31–60', body: 'Run 3 paid pilots. Measure collection effort, review time and actionable findings.' },
    { title: 'Days 61–90', body: 'Seek 2 repeat or expanded assessments. Compare delivery cost with what buyers actually pay.' },
  ], takeaway: 'Reassess if customers will not pay, repeat the review or accept the collection effort.' },
  { eyebrow: 'GROWTH VERDICT', title: 'Promising—but conditional', summary: 'Invest in focused validation, not a claim that growth is guaranteed.', columns: [
    { title: 'Upside', body: 'A narrow access-review workflow can win when buyers need explainable evidence quickly.' },
    { title: 'Downside', body: 'Manual work, long trust reviews and bundled incumbent tools can constrain adoption and margins.' },
    { title: 'Decision', body: 'Proceed with paid pilots and one reliable collector; expand only after repeat usage and viable costs.' },
  ], takeaway: 'No revenue, market-size or growth forecast is asserted: customer and cost data are not available.' },
  { eyebrow: 'RESEARCH REFERENCES', title: 'Sources & scope', summary: 'Reviewed 1 December 2026. Product statements are based on this application’s current code.', columns: [
    { title: 'Demand', body: 'McKinsey · The State of AI 2025 (5 Nov 2025). Historical survey, not a GuardMint demand forecast.' },
    { title: 'Security', body: 'OWASP · AI Agent Security Cheat Sheet. NIST · Design Tenets for Agent Identity Management Systems (27 Oct 2026).' },
    { title: 'Competition & policy', body: 'Noma agentic identity; SailPoint Agentic Fabric; European Commission AI Act overview.' },
  ], takeaway: 'The companion report includes clickable source URLs, detailed limitations and recommended next steps.' },
];

export const RESEARCH_SOURCES = [
  { label: 'McKinsey · State of AI 2025', url: 'https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai-2025' },
  { label: 'OWASP · AI Agent Security Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html' },
  { label: 'NIST · Agent identity design tenets', url: 'https://www.nist.gov/blogs/cybersecurity-insights/design-tenets-agent-identity-management-systems' },
  { label: 'Noma · Agentic identity', url: 'https://noma.security/solutions/agentic-identity' },
  { label: 'SailPoint · Agentic Fabric', url: 'https://www.sailpoint.com/products/agentic-fabric' },
  { label: 'European Commission · AI Act', url: 'https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai' },
];