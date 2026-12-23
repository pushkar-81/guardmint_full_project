import { Injectable } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { DbService } from '../db/db.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { Access } from '../data/access.js';
import { collectReadOnly, missingCredentialResult } from './lib/collect.js';
import { mapGitHubRepos } from './lib/github.js';
import { connectorDescriptor } from './lib/registry.js';
import { mapStripeAccount } from './lib/stripe.js';
import type { CollectionResult, ConnectorReadiness } from './lib/types.js';
import { connectorReadiness, requireConnectorSecrets, stripeRestrictedKey } from './credentials.js';
import { githubInstallationToken } from './github-token.js';

@Injectable()
export class ConnectorsService {
  constructor(private readonly db: DbService) {}

  readiness(): ConnectorReadiness[] {
    return connectorReadiness();
  }

  async collect(
    user: AuthUser,
    input: { connectorKey: string; orgId: string; caseId: string; environment?: string; grantedScopes?: string[] },
  ): Promise<CollectionResult & { evidenceId: string | null }> {
    const access = new Access(this.db, user.id);
    if (!(await access.canOperate(input.orgId))) {
      throw new Error('You need the operator or admin role');
    }
    const caseRes = await this.db.query<{ org_id: string; is_demo: boolean }>(
      'SELECT org_id, is_demo FROM public.audit_cases WHERE id = $1',
      [input.caseId],
    );
    const auditCase = caseRes.rows[0];
    if (!auditCase || auditCase.org_id !== input.orgId) throw new Error('Record organization does not match its audit case');
    if (auditCase.is_demo) throw new Error('Choose a non-demo audit case');

    const descriptor = connectorDescriptor(input.connectorKey);
    if (!descriptor) return emptyFail(input.connectorKey, 'Unknown connector');

    const secrets = requireConnectorSecrets(descriptor.key);
    if (!secrets.ok) return { ...missingCredentialResult(descriptor, secrets.missing), evidenceId: null };

    const environment = input.environment?.trim() || 'production';
    const grantedScopes = input.grantedScopes?.length ? input.grantedScopes : descriptor.readScopes;
    let result: CollectionResult;

    if (descriptor.key === 'github') {
      const token = await githubInstallationToken();
      result = await collectReadOnly({
        connectorKey: 'github',
        environment,
        grantedScopes,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'X-GitHub-Api-Version': '2022-11-28',
        },
        pulls: [
          {
            url: 'https://api.github.com/installation/repositories',
            resource: 'repositories',
            action: 'repo:read',
            map: mapGitHubRepos,
          },
        ],
      });
    } else if (descriptor.key === 'stripe') {
      const key = stripeRestrictedKey() ?? '';
      result = await collectReadOnly({
        connectorKey: 'stripe',
        environment,
        grantedScopes,
        stripeKeyPrefix: key,
        headers: { Authorization: `Bearer ${key}` },
        pulls: [
          {
            url: 'https://api.stripe.com/v1/account',
            resource: 'account',
            action: 'account:read',
            map: mapStripeAccount,
          },
        ],
      });
    } else {
      result = emptyFail(
        descriptor.key,
        `${descriptor.name} credentials are present, but the live ${descriptor.authType} handshake is not completed in this build.`,
      );
    }

    const evidenceId = await this.persist(user, input.orgId, input.caseId, descriptor.systemName, result);
    return { ...result, evidenceId };
  }

  private async persist(
    user: AuthUser,
    orgId: string,
    caseId: string,
    systemName: string,
    result: CollectionResult,
  ): Promise<string | null> {
    if (result.rows.length === 0) return null;
    const snapshot = JSON.stringify({ checksum: result.checksum, rows: result.rows, gaps: result.gaps });
    const hash = 'sha256:' + createHash('sha256').update(snapshot).digest('hex');
    const review = result.status !== 'complete' || result.rows.some((row) => row.effective_status !== 'verified');
    const access = new Access(this.db, user.id);
    const processing = review || !(await access.canReview(orgId)) ? 'review_needed' : 'accepted';
    const inserted = await this.db.query<{ id: string }>(
      `INSERT INTO public.evidence (
         org_id, case_id, title, source_system, collection_method, evidence_type, file_name, file_hash,
         storage_path, redaction_status, processing_status, record_count, authority, uploaded_by
       ) VALUES ($1,$2,$3,$4,'api','permission_export',$5,$6,NULL,'not_required',$7,$8,'authoritative',$9)
       RETURNING id`,
      [
        orgId,
        caseId,
        `${systemName} connector pull`,
        systemName,
        `${result.connector}-${result.runId}.json`,
        hash,
        processing,
        result.rows.length,
        user.id,
      ],
    );
    const evidenceId = inserted.rows[0]!.id;
    const agents = await this.db.query<{ id: string; identity: string | null }>(
      'SELECT id, identity FROM public.agents WHERE case_id = $1',
      [caseId],
    );
    const byIdentity = new Map(agents.rows.map((agent) => [agent.identity?.toLowerCase() ?? '', agent.id]));
    for (const row of result.rows) {
      await this.db.query(
        `INSERT INTO public.access_records (
           org_id, case_id, evidence_id, agent_id, identity, system_name, account_role, resource, action,
           environment, intended_purpose, configured_permission, declared, configured, effective_status,
           observed_activity, grant_path, approval_required, is_sensitive, conflict, import_status
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,false,$13,$14,$15,$16,$17,$18,false,$19)`,
        [
          orgId,
          caseId,
          evidenceId,
          byIdentity.get(row.identity.toLowerCase()) ?? null,
          row.identity,
          row.system,
          row.account_role || null,
          row.resource,
          row.action,
          row.environment,
          row.intended_purpose || null,
          row.configured_permission || null,
          !!row.configured_permission,
          row.effective_status,
          row.observed_activity || null,
          row.grant_path || null,
          row.approval_required === 'true',
          row.is_sensitive === 'true',
          row.effective_status === 'unknown' ? 'review' : 'accepted',
        ],
      );
    }
    await this.db.query(
      `INSERT INTO public.audit_events (org_id, case_id, actor_id, event_type, summary, metadata)
       VALUES ($1,$2,$3,'evidence.collected',$4,$5::jsonb)`,
      [
        orgId,
        caseId,
        user.id,
        `${systemName} connector run ${result.status}`,
        JSON.stringify({
          connector: result.connector,
          run_id: result.runId,
          checksum: result.checksum,
          status: result.status,
          gaps: result.gaps,
        }),
      ],
    );
    return evidenceId;
  }
}

function emptyFail(connector: string, reason: string): CollectionResult & { evidenceId: null } {
  return {
    connector,
    runId: randomUUID(),
    status: 'failed',
    checksum: '',
    calls: [],
    rows: [],
    gaps: [reason],
    unlinkedIdentities: [],
    partialReason: reason,
    evidenceId: null,
  };
}
