import { Injectable } from '@nestjs/common';
import { DbService } from '../db/db.service.js';
import {
  COLUMNS,
  JSON_COLUMNS,
  UUID_ARRAY_COLUMNS,
  assertColumn,
  isTable,
  type TableName,
} from '../db/tables.js';
import type { AuthUser } from '../auth/auth.types.js';
import { Access } from './access.js';
import type { DataQuery, QueryResult } from './query.types.js';

const OPERATOR_TABLES = new Set<TableName>([
  'audit_cases',
  'agents',
  'systems',
  'connections',
  'evidence',
  'access_records',
  'approval_controls',
]);

const TEAM_TABLES = new Set<TableName>([
  'findings',
  'finding_comments',
  'report_revisions',
  'reviews',
  'remediation_items',
]);

const CASE_CHILD_TABLES = new Set<TableName>([
  'agents',
  'systems',
  'evidence',
  'access_records',
  'approval_controls',
  'findings',
  'remediation_items',
  'report_revisions',
  'reviews',
  'audit_events',
]);

const FINDING_CHILD_TABLES = new Set<TableName>(['finding_comments', 'remediation_items', 'reviews']);

@Injectable()
export class DataService {
  constructor(private readonly db: DbService) {}

  async run(query: DataQuery, user: AuthUser | null): Promise<QueryResult> {
    try {
      if (!isTable(query.table)) return fail('Unknown table');
      const table = query.table;
      if (table === 'audit_requests' && query.action === 'insert') {
        return await this.insertAuditRequest(query);
      }
      if (!user) return fail('Unauthorized');
      const access = new Access(this.db, user.id);
      switch (query.action) {
        case 'select':
          return await this.select(table, query, access);
        case 'insert':
          return await this.insert(table, query, access, user);
        case 'update':
          return await this.update(table, query, access, user);
        case 'delete':
          return await this.remove(table, query, access);
        case 'upsert':
          return await this.upsert(table, query, access, user);
        default:
          return fail('Unknown action');
      }
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Query failed');
    }
  }

  private async select(table: TableName, query: DataQuery, access: Access): Promise<QueryResult> {
    const columns = this.parseColumns(table, query.columns);
    const params: unknown[] = [];
    const where = await this.readScope(table, access, params);
    this.applyFilters(table, query.filters ?? [], where, params);
    const order = this.orderSql(table, query.orders ?? []);
    const sql = `SELECT ${columns} FROM public.${table}${where.length ? ` WHERE ${where.join(' AND ')}` : ''}${order}`;
    const res = await this.db.query(sql, params);
    return this.shape(res.rows, query);
  }

  private async insert(table: TableName, query: DataQuery, access: Access, user: AuthUser): Promise<QueryResult> {
    const rows = this.asRows(query.values);
    const inserted: Record<string, unknown>[] = [];
    for (const raw of rows) {
      const row = await this.prepareInsert(table, raw, access, user);
      const keys = Object.keys(row);
      const params = keys.map((key) => this.encode(table, key, row[key]));
      const placeholders = keys.map((_, i) => `$${i + 1}`);
      const sql = `INSERT INTO public.${table} (${keys.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
      const res = await this.db.query(sql, params);
      const saved = res.rows[0] as Record<string, unknown>;
      await this.afterInsert(table, saved, user);
      inserted.push(saved);
    }
    if (!query.returning) return { data: null, error: null };
    return this.shape(inserted, query);
  }

  private async update(table: TableName, query: DataQuery, access: Access, user: AuthUser): Promise<QueryResult> {
    const patch = this.asRows(query.values)[0];
    if (!patch) return fail('Update requires values');
    const existing = await this.matchingRows(table, query, access);
    const updated: Record<string, unknown>[] = [];
    for (const current of existing) {
      await this.assertWrite(table, 'update', current, access);
      const next = await this.prepareUpdate(table, current, patch, access, user);
      const keys = Object.keys(next);
      if (!keys.length) {
        updated.push(current);
        continue;
      }
      const params = keys.map((key) => this.encode(table, key, next[key]));
      params.push(current.id);
      const sets = keys.map((key, i) => `${key} = $${i + 1}`);
      const res = await this.db.query(
        `UPDATE public.${table} SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING *`,
        params,
      );
      const saved = res.rows[0] as Record<string, unknown>;
      await this.afterUpdate(table, current, saved, user);
      updated.push(saved);
    }
    if (!query.returning) return { data: null, error: null };
    return this.shape(updated, query);
  }

  private async remove(table: TableName, query: DataQuery, access: Access): Promise<QueryResult> {
    const existing = await this.matchingRows(table, query, access);
    for (const current of existing) {
      await this.assertWrite(table, 'delete', current, access);
      await this.db.query(`DELETE FROM public.${table} WHERE id = $1`, [current.id]);
    }
    return { data: null, error: null };
  }

  private async upsert(table: TableName, query: DataQuery, access: Access, user: AuthUser): Promise<QueryResult> {
    const conflict = (query.onConflict ?? 'id').split(',').map((part) => part.trim());
    for (const column of conflict) assertColumn(table, column);
    const rows = this.asRows(query.values);
    const saved: Record<string, unknown>[] = [];
    for (const raw of rows) {
      const found = await this.findConflict(table, raw, conflict);
      if (found) {
        if (query.ignoreDuplicates) {
          saved.push(found);
          continue;
        }
        const result = await this.update(
          table,
          { ...query, action: 'update', values: raw, filters: [{ column: 'id', value: found.id }], returning: true },
          access,
          user,
        );
        if (result.error) return result;
        const row = Array.isArray(result.data) ? result.data[0] : result.data;
        if (row) saved.push(row as Record<string, unknown>);
      } else {
        const result = await this.insert(table, { ...query, action: 'insert', values: raw, returning: true }, access, user);
        if (result.error) return result;
        const row = Array.isArray(result.data) ? result.data[0] : result.data;
        if (row) saved.push(row as Record<string, unknown>);
      }
    }
    if (!query.returning) return { data: null, error: null };
    return this.shape(saved, query);
  }

  private async insertAuditRequest(query: DataQuery): Promise<QueryResult> {
    const row = this.asRows(query.values)[0];
    if (!row) return fail('Insert requires values');
    const name = String(row.name ?? '').trim();
    const email = String(row.email ?? '').trim();
    const company = String(row.company ?? '').trim();
    const role = row.role == null ? null : String(row.role);
    const agentCount = row.agent_count == null ? null : String(row.agent_count);
    const message = row.message == null ? null : String(row.message);
    if (name.length < 1 || name.length > 200) return fail('Invalid name');
    if (email.length < 3 || email.length > 320 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Invalid email');
    if (company.length < 1 || company.length > 200) return fail('Invalid company');
    if (role && role.length > 200) return fail('Invalid role');
    if (agentCount && agentCount.length > 50) return fail('Invalid agent count');
    if (message && message.length > 5000) return fail('Invalid message');
    await this.db.query(
      `INSERT INTO public.audit_requests (name, email, company, role, agent_count, message)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [name, email, company, role, agentCount, message],
    );
    return { data: null, error: null };
  }

  private async prepareInsert(
    table: TableName,
    raw: Record<string, unknown>,
    access: Access,
    user: AuthUser,
  ): Promise<Record<string, unknown>> {
    const row = this.pick(table, raw);
    if (table === 'organizations') {
      if (row.created_by && row.created_by !== user.id) throw new Error('created_by must be the signed-in user');
      row.created_by = user.id;
      row.is_demo = false;
      if (!row.name || String(row.name).trim().length < 1) throw new Error('Name is required');
      return row;
    }
    if (table === 'profiles') throw new Error('Profiles are created with the account');
    if (table === 'audit_rules') throw new Error('Audit rules are read-only');

    const orgId = await this.resolveOrg(table, row);
    if (orgId) row.org_id = orgId;
    await this.assertWrite(table, 'insert', row, access);
    await this.assertParents(table, row);

    if (table === 'finding_comments') {
      row.author_id = user.id;
      if (!row.body || String(row.body).length < 1 || String(row.body).length > 4000) throw new Error('Comment must be 1 to 4000 characters');
    }
    if (table === 'reviews') {
      if (!(await access.canReview(String(row.org_id)))) throw new Error('Only a reviewer can record a review');
      row.reviewer_id = user.id;
    }
    if (table === 'audit_events') {
      row.actor_id = user.id;
      await this.guardExport(row);
    }
    if (table === 'evidence') {
      row.uploaded_by = user.id;
      this.guardStoragePath(row);
      if (row.processing_status === 'accepted' && !(await access.canReview(String(row.org_id)))) {
        row.processing_status = 'review_needed';
      }
      if (!row.processing_status && !(await access.canReview(String(row.org_id)))) {
        row.processing_status = 'review_needed';
      }
    }
    if (table === 'report_revisions') {
      if (row.status && row.status !== 'draft') throw new Error('New report revisions start as draft');
      row.status = 'draft';
      row.created_by = row.created_by ?? user.id;
    }
    if (table === 'remediation_items' && row.status === 'verified_closed') {
      await this.guardRemediationClose(row, access);
    }
    if (table === 'findings') {
      row.status = row.status ?? 'proposed';
    }
    return row;
  }

  private async prepareUpdate(
    table: TableName,
    current: Record<string, unknown>,
    raw: Record<string, unknown>,
    access: Access,
    user: AuthUser,
  ): Promise<Record<string, unknown>> {
    const patch = this.pick(table, raw);
    delete patch.id;
    delete patch.created_at;
    const next = { ...current, ...patch };

    if (table === 'findings' && patch.status !== undefined && patch.status !== current.status) {
      if (!(await access.canReview(String(current.org_id)))) throw new Error('Only a reviewer can record a finding decision');
      patch.decided_by = user.id;
      patch.decided_at = new Date().toISOString();
    }
    if (table === 'evidence') {
      delete patch.uploaded_by;
      delete patch.file_hash;
      this.guardStoragePath(next);
      if (patch.processing_status !== undefined && patch.processing_status !== current.processing_status) {
        if (!(await access.canReview(String(current.org_id)))) throw new Error('Only a reviewer can accept or reject evidence');
      }
    }
    if (table === 'report_revisions') {
      await this.guardReport(current, next, patch, access, user);
    }
    if (table === 'remediation_items' && next.status === 'verified_closed' && current.status !== 'verified_closed') {
      await this.guardRemediationClose(next, access);
    }
    if (table === 'audit_cases') patch.updated_at = new Date().toISOString();
    await this.assertParents(table, next);
    return patch;
  }

  private async guardReport(
    current: Record<string, unknown>,
    next: Record<string, unknown>,
    patch: Record<string, unknown>,
    access: Access,
    user: AuthUser,
  ): Promise<void> {
    if (current.status === 'approved') {
      const onlySupersede =
        next.status === 'superseded' &&
        JSON.stringify(next.snapshot) === JSON.stringify(current.snapshot) &&
        next.leadership_decision === current.leadership_decision;
      if (!onlySupersede) throw new Error('Approved report revisions are frozen; create a new revision');
      return;
    }
    if (current.status === 'superseded') throw new Error('Superseded revisions cannot change');
    if (next.status === 'approved') {
      if (!(await access.canReview(String(current.org_id)))) throw new Error('Only a reviewer can approve a report');
      const caseRes = await this.db.query<{ operator_id: string | null }>(
        'SELECT operator_id FROM public.audit_cases WHERE id = $1',
        [current.case_id],
      );
      const operatorId = caseRes.rows[0]?.operator_id;
      if (operatorId && operatorId === user.id) throw new Error('The case operator cannot approve their own report');
      if (!next.leadership_decision) throw new Error('A leadership decision is required');
      patch.approved_by = user.id;
      patch.approved_at = new Date().toISOString();
    }
  }

  private async afterInsert(table: TableName, row: Record<string, unknown>, user: AuthUser): Promise<void> {
    if (table === 'organizations') {
      await this.db.query(
        `INSERT INTO public.organization_members (org_id, user_id, role)
         VALUES ($1, $2, 'admin'), ($1, $2, 'operator')
         ON CONFLICT DO NOTHING`,
        [row.id, user.id],
      );
    }
  }

  private async afterUpdate(
    table: TableName,
    previous: Record<string, unknown>,
    row: Record<string, unknown>,
    user: AuthUser,
  ): Promise<void> {
    if (table === 'report_revisions' && row.status === 'approved' && previous.status !== 'approved') {
      await this.db.query(
        `UPDATE public.audit_cases
         SET status = 'approved', reviewer_id = $2, updated_at = now()
         WHERE id = $1 AND status IN ('draft','scoped','collecting','reviewing')`,
        [row.case_id, user.id],
      );
    }
  }

  private async assertWrite(
    table: TableName,
    action: 'insert' | 'update' | 'delete',
    row: Record<string, unknown>,
    access: Access,
  ): Promise<void> {
    if (table === 'organizations') {
      if (action === 'insert') return;
      if (row.is_demo) throw new Error('The demo organization is read-only');
      if (!(await access.hasRole(String(row.id), 'admin'))) throw new Error('Only administrators can change this organization');
      return;
    }
    if (table === 'profiles') {
      if (action !== 'update' || row.id !== access.userId) throw new Error('You can only update your own profile');
      return;
    }
    if (table === 'organization_members') {
      const orgId = String(row.org_id);
      if (!(await access.hasRole(orgId, 'admin'))) throw new Error('Only administrators can manage members');
      if (action === 'delete' && row.user_id === access.userId) throw new Error('You cannot remove your own membership');
      return;
    }
    if (table === 'audit_rules' || table === 'audit_requests') throw new Error('This table is read-only');
    const orgId = String(row.org_id ?? '');
    if (!orgId) throw new Error('org_id is required');
    if (table === 'audit_events') {
      if (action !== 'insert' || !(await access.isMember(orgId))) throw new Error('Not allowed');
      return;
    }
    if (table === 'access_records' && action === 'update') throw new Error('Access records cannot be changed after import');
    if (table === 'report_revisions' && action === 'delete') throw new Error('Report revisions cannot be deleted');
    if (OPERATOR_TABLES.has(table)) {
      if (table === 'evidence' && action === 'update' && (await access.canReview(orgId))) return;
      if (!(await access.canOperate(orgId))) throw new Error('You need the operator or admin role');
      return;
    }
    if (TEAM_TABLES.has(table)) {
      const operate = await access.canOperate(orgId);
      const review = await access.canReview(orgId);
      if (action === 'delete') {
        if (!operate) throw new Error('You need the operator or admin role');
        return;
      }
      if (!operate && !review) throw new Error('Not allowed');
      if (table === 'reviews' && action === 'insert' && !review) throw new Error('Only a reviewer can record a review');
      if (table === 'finding_comments' && action === 'insert' && !operate && !review) throw new Error('Not allowed');
      return;
    }
    throw new Error('Not allowed');
  }

  private async readScope(table: TableName, access: Access, params: unknown[]): Promise<string[]> {
    if (table === 'audit_requests') throw new Error('Not allowed');
    if (table === 'audit_rules') {
      const orgs = await access.memberOrgIds();
      if (!orgs.length) throw new Error('Not allowed');
      return [];
    }
    if (table === 'profiles') {
      params.push(access.userId);
      return [
        `(id = $1 OR EXISTS (
          SELECT 1 FROM public.organization_members a
          JOIN public.organization_members b ON a.org_id = b.org_id
          WHERE a.user_id = $1 AND b.user_id = public.profiles.id
        ))`,
      ];
    }
    if (table === 'organizations') {
      params.push(access.userId);
      return [`EXISTS (SELECT 1 FROM public.organization_members m WHERE m.org_id = public.organizations.id AND m.user_id = $1)`];
    }
    params.push(access.userId);
    return [
      `EXISTS (SELECT 1 FROM public.organization_members m WHERE m.org_id = public.${table}.org_id AND m.user_id = $1)`,
    ];
  }

  private async matchingRows(table: TableName, query: DataQuery, access: Access): Promise<Record<string, unknown>[]> {
    const params: unknown[] = [];
    const where = await this.readScope(table, access, params);
    this.applyFilters(table, query.filters ?? [], where, params);
    const res = await this.db.query(`SELECT * FROM public.${table}${where.length ? ` WHERE ${where.join(' AND ')}` : ''}`, params);
    return res.rows as Record<string, unknown>[];
  }

  private async findConflict(table: TableName, row: Record<string, unknown>, conflict: string[]): Promise<Record<string, unknown> | null> {
    const params = conflict.map((column) => row[column]);
    if (params.some((value) => value === undefined)) return null;
    const where = conflict.map((column, i) => `${column} = $${i + 1}`);
    const res = await this.db.query(`SELECT * FROM public.${table} WHERE ${where.join(' AND ')} LIMIT 1`, params);
    return (res.rows[0] as Record<string, unknown> | undefined) ?? null;
  }

  private async resolveOrg(table: TableName, row: Record<string, unknown>): Promise<string | null> {
    if (row.org_id) return String(row.org_id);
    if (table === 'finding_comments' && row.finding_id) {
      const res = await this.db.query<{ org_id: string }>('SELECT org_id FROM public.findings WHERE id = $1', [row.finding_id]);
      return res.rows[0]?.org_id ?? null;
    }
    return null;
  }

  private async assertParents(table: TableName, row: Record<string, unknown>): Promise<void> {
    if (CASE_CHILD_TABLES.has(table) && row.case_id) {
      const res = await this.db.query<{ org_id: string }>('SELECT org_id FROM public.audit_cases WHERE id = $1', [row.case_id]);
      if (!res.rows[0] || res.rows[0].org_id !== row.org_id) throw new Error('Record organization does not match its audit case');
    }
    if (FINDING_CHILD_TABLES.has(table) && row.finding_id) {
      const res = await this.db.query<{ org_id: string }>('SELECT org_id FROM public.findings WHERE id = $1', [row.finding_id]);
      if (!res.rows[0] || res.rows[0].org_id !== row.org_id) throw new Error('Record organization does not match its finding');
    }
  }

  private guardStoragePath(row: Record<string, unknown>): void {
    if (!row.storage_path) return;
    const folder = String(row.storage_path).split('/')[0];
    if (folder !== String(row.org_id)) throw new Error('Evidence file must be stored in its organization folder');
  }

  private async guardExport(row: Record<string, unknown>): Promise<void> {
    if (row.event_type !== 'report.exported') return;
    const metadata = (row.metadata ?? {}) as { revision_id?: string };
    const res = await this.db.query(
      `SELECT 1 FROM public.report_revisions WHERE id = $1 AND status = 'approved' AND org_id = $2`,
      [metadata.revision_id ?? null, row.org_id],
    );
    if (!res.rowCount) throw new Error('Only approved report revisions can be exported');
  }

  private async guardRemediationClose(row: Record<string, unknown>, access: Access): Promise<void> {
    if (!(await access.canReview(String(row.org_id)))) throw new Error('Only a reviewer can verify and close remediation');
    if (!row.recheck_evidence || !String(row.recheck_evidence).trim()) {
      throw new Error('Recheck evidence is required before closing');
    }
  }

  private pick(table: TableName, raw: Record<string, unknown>): Record<string, unknown> {
    const row: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (value === undefined) continue;
      assertColumn(table, key);
      row[key] = value;
    }
    return row;
  }

  private parseColumns(table: TableName, columns?: string): string {
    if (!columns || columns.trim() === '*') return '*';
    const parts = columns.split(',').map((part) => part.trim()).filter(Boolean);
    for (const part of parts) assertColumn(table, part);
    return parts.join(', ');
  }

  private applyFilters(table: TableName, filters: { column: string; value: unknown }[], where: string[], params: unknown[]): void {
    for (const filter of filters) {
      assertColumn(table, filter.column);
      params.push(filter.value);
      where.push(`${filter.column} = $${params.length}`);
    }
  }

  private orderSql(table: TableName, orders: { column: string; ascending?: boolean }[]): string {
    if (!orders.length) return '';
    const parts = orders.map((order) => {
      assertColumn(table, order.column);
      return `${order.column} ${order.ascending === false ? 'DESC' : 'ASC'}`;
    });
    return ` ORDER BY ${parts.join(', ')}`;
  }

  private encode(table: TableName, column: string, value: unknown): unknown {
    void table;
    if (value === undefined) return null;
    if (JSON_COLUMNS.has(column)) return JSON.stringify(value ?? {});
    if (UUID_ARRAY_COLUMNS.has(column) && Array.isArray(value)) return value;
    return value;
  }

  private asRows(values: DataQuery['values']): Record<string, unknown>[] {
    if (!values) return [];
    return Array.isArray(values) ? values : [values];
  }

  private shape(rows: unknown[], query: DataQuery): QueryResult {
    if (query.single === 'single') {
      if (rows.length !== 1) return fail('Expected a single row');
      return { data: rows[0], error: null };
    }
    if (query.single === 'maybe') {
      if (rows.length > 1) return fail('Expected at most one row');
      return { data: rows[0] ?? null, error: null };
    }
    return { data: rows, error: null };
  }
}

function fail(message: string): QueryResult {
  return { data: null, error: { message } };
}
