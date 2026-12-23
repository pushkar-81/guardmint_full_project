export const TABLES = [
  'organizations',
  'profiles',
  'organization_members',
  'audit_cases',
  'agents',
  'systems',
  'connections',
  'evidence',
  'access_records',
  'approval_controls',
  'audit_rules',
  'findings',
  'finding_comments',
  'report_revisions',
  'reviews',
  'remediation_items',
  'audit_events',
  'audit_requests',
] as const;

export type TableName = (typeof TABLES)[number];

export const COLUMNS: Record<TableName, readonly string[]> = {
  organizations: ['id', 'name', 'industry', 'primary_contact', 'is_demo', 'created_by', 'created_at'],
  profiles: ['id', 'full_name', 'email', 'title', 'created_at'],
  organization_members: ['id', 'org_id', 'user_id', 'role', 'created_at'],
  audit_cases: [
    'id', 'org_id', 'title', 'status', 'audit_owner', 'operator_id', 'reviewer_id', 'environments',
    'period_start', 'period_end', 'excluded_systems', 'excluded_operations', 'approval_requirements',
    'collection_method', 'retention_until', 'scope_approved_at', 'scope_approved_by', 'is_demo',
    'created_by', 'created_at', 'updated_at',
  ],
  agents: [
    'id', 'org_id', 'case_id', 'name', 'description', 'purpose', 'owner', 'environment', 'identity',
    'identity_type', 'connected_tools', 'intended_actions', 'sensitive_actions', 'audit_status', 'created_at',
  ],
  systems: ['id', 'org_id', 'case_id', 'connector_key', 'name', 'category', 'resources_included', 'created_at'],
  connections: ['id', 'org_id', 'connector_key', 'status', 'is_demo', 'scopes', 'last_collected_at', 'authorized_by', 'created_at'],
  evidence: [
    'id', 'org_id', 'case_id', 'title', 'source_system', 'collection_method', 'evidence_type', 'collected_at',
    'window_start', 'window_end', 'file_name', 'file_hash', 'storage_path', 'redaction_status',
    'processing_status', 'record_count', 'authority', 'is_synthetic', 'uploaded_by', 'created_at',
  ],
  access_records: [
    'id', 'org_id', 'case_id', 'agent_id', 'evidence_id', 'identity', 'system_name', 'account_role',
    'resource', 'action', 'environment', 'intended_purpose', 'configured_permission', 'declared',
    'configured', 'effective_status', 'observed_activity', 'grant_path', 'approval_required',
    'is_sensitive', 'conflict', 'import_status', 'created_at',
  ],
  approval_controls: [
    'id', 'org_id', 'case_id', 'access_record_id', 'evidence_id', 'action', 'requester', 'approver',
    'independent', 'downstream_enforced', 'covers_exact', 'audit_record', 'bypass_possible', 'result',
    'notes', 'created_at',
  ],
  audit_rules: ['id', 'code', 'version', 'title', 'description', 'severity', 'enabled', 'created_at'],
  findings: [
    'id', 'org_id', 'case_id', 'agent_id', 'rule_code', 'rule_version', 'title', 'description',
    'identity', 'system_name', 'resource', 'action', 'severity', 'confidence', 'evidence_status',
    'evidence_ids', 'reasoning', 'business_impact', 'recommendation', 'proposed_owner', 'due_date',
    'recheck_method', 'status', 'decided_by', 'decided_at', 'fingerprint', 'created_at',
  ],
  finding_comments: ['id', 'org_id', 'finding_id', 'author_id', 'body', 'created_at'],
  report_revisions: [
    'id', 'org_id', 'case_id', 'revision', 'status', 'leadership_decision', 'decision_rationale',
    'snapshot', 'approved_by', 'approved_at', 'created_by', 'second_reviewed_by', 'created_at',
  ],
  reviews: ['id', 'org_id', 'case_id', 'finding_id', 'report_revision_id', 'reviewer_id', 'decision', 'comment', 'created_at'],
  remediation_items: [
    'id', 'org_id', 'case_id', 'finding_id', 'owner', 'corrective_action', 'target_date',
    'customer_status', 'status', 'recheck_evidence', 'reviewer_decision', 'recheck_date', 'created_at',
  ],
  audit_events: ['id', 'org_id', 'case_id', 'actor_id', 'event_type', 'summary', 'metadata', 'created_at'],
  audit_requests: ['id', 'name', 'email', 'company', 'role', 'agent_count', 'message', 'created_at'],
};

export const JSON_COLUMNS = new Set(['snapshot', 'metadata']);
export const UUID_ARRAY_COLUMNS = new Set(['evidence_ids']);

export function isTable(name: string): name is TableName {
  return (TABLES as readonly string[]).includes(name);
}

export function assertColumn(table: TableName, column: string): void {
  if (!COLUMNS[table].includes(column)) {
    throw new Error(`Unknown column ${column} on ${table}`);
  }
}
