import { DbService } from '../db/db.service.js';

export type Role = 'admin' | 'operator' | 'reviewer' | 'viewer';

export class Access {
  constructor(
    private readonly db: DbService,
    readonly userId: string | null,
  ) {}

  async roles(orgId: string): Promise<Role[]> {
    if (!this.userId) return [];
    const res = await this.db.query<{ role: Role }>(
      'SELECT role FROM public.organization_members WHERE org_id = $1 AND user_id = $2',
      [orgId, this.userId],
    );
    return res.rows.map((r) => r.role);
  }

  async isMember(orgId: string): Promise<boolean> {
    return (await this.roles(orgId)).length > 0;
  }

  async hasRole(orgId: string, role: Role): Promise<boolean> {
    return (await this.roles(orgId)).includes(role);
  }

  async canOperate(orgId: string): Promise<boolean> {
    const roles = await this.roles(orgId);
    return roles.includes('admin') || roles.includes('operator');
  }

  async canReview(orgId: string): Promise<boolean> {
    const roles = await this.roles(orgId);
    return roles.includes('admin') || roles.includes('reviewer');
  }

  async memberOrgIds(): Promise<string[]> {
    if (!this.userId) return [];
    const res = await this.db.query<{ org_id: string }>(
      'SELECT DISTINCT org_id FROM public.organization_members WHERE user_id = $1',
      [this.userId],
    );
    return res.rows.map((r) => r.org_id);
  }
}
