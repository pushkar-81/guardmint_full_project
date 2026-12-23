import { Injectable, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { DbService } from '../db/db.service.js';
import type { AuthUser, SessionPayload } from './auth.types.js';

const DEMO_ORG = '00000000-0000-0000-0000-0000000000d1';
const TOKEN_TTL_SEC = 60 * 60 * 24 * 7;

@Injectable()
export class AuthService {
  constructor(private readonly db: DbService) {}

  private secret(): string {
    return process.env.JWT_SECRET ?? 'guardmint-dev-secret-change-me';
  }

  sign(user: AuthUser): string {
    return jwt.sign({ sub: user.id, email: user.email }, this.secret(), { expiresIn: TOKEN_TTL_SEC });
  }

  verify(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.secret()) as { sub?: string; email?: string };
      if (!payload.sub || !payload.email) throw new Error('bad token');
      return { id: payload.sub, email: payload.email, full_name: null };
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }

  sessionFor(user: AuthUser): SessionPayload {
    return {
      access_token: this.sign(user),
      token_type: 'bearer',
      expires_in: TOKEN_TTL_SEC,
      user: {
        id: user.id,
        email: user.email,
        user_metadata: { full_name: user.full_name },
        identities: [{ id: user.id }],
      },
    };
  }

  async userById(id: string): Promise<AuthUser | null> {
    const res = await this.db.query<{ id: string; email: string; full_name: string | null }>(
      'SELECT id, email, full_name FROM public.users WHERE id = $1',
      [id],
    );
    return res.rows[0] ?? null;
  }

  async signUp(email: string, password: string, fullName: string | null): Promise<{
    user: SessionPayload['user'];
    session: SessionPayload | null;
    error: { message: string } | null;
  }> {
    const normalized = email.trim().toLowerCase();
    if (!normalized || password.length < 8) {
      return { user: this.emptyUser(), session: null, error: { message: 'Enter a valid email and a password of at least 8 characters' } };
    }
    const existing = await this.db.query('SELECT id FROM public.users WHERE email = $1', [normalized]);
    if (existing.rowCount) {
      return {
        user: { id: '00000000-0000-0000-0000-000000000000', email: normalized, user_metadata: { full_name: null }, identities: [] },
        session: null,
        error: null,
      };
    }
    const hash = await bcrypt.hash(password, 10);
    const inserted = await this.db.query<{ id: string; email: string; full_name: string | null }>(
      'INSERT INTO public.users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id, email, full_name',
      [normalized, hash, fullName],
    );
    const user = inserted.rows[0]!;
    await this.db.query(
      'INSERT INTO public.profiles (id, full_name, email) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
      [user.id, fullName, user.email],
    );
    await this.db.query(
      `INSERT INTO public.organization_members (org_id, user_id, role)
       VALUES ($1, $2, 'viewer') ON CONFLICT DO NOTHING`,
      [DEMO_ORG, user.id],
    );
    const session = this.sessionFor(user);
    return { user: session.user, session, error: null };
  }

  async signIn(email: string, password: string): Promise<{ session: SessionPayload | null; error: { message: string } | null }> {
    const normalized = email.trim().toLowerCase();
    const res = await this.db.query<{ id: string; email: string; full_name: string | null; password_hash: string }>(
      'SELECT id, email, full_name, password_hash FROM public.users WHERE email = $1',
      [normalized],
    );
    const row = res.rows[0];
    if (!row || !(await bcrypt.compare(password, row.password_hash))) {
      return { session: null, error: { message: 'Invalid login credentials' } };
    }
    return { session: this.sessionFor(row), error: null };
  }

  async updatePassword(userId: string, next: string, current?: string): Promise<{ error: { message: string } | null }> {
    if (next.length < 8) return { error: { message: 'Use at least 8 characters' } };
    const res = await this.db.query<{ password_hash: string }>('SELECT password_hash FROM public.users WHERE id = $1', [userId]);
    const row = res.rows[0];
    if (!row) return { error: { message: 'Auth session missing' } };
    if (current !== undefined && !(await bcrypt.compare(current, row.password_hash))) {
      return { error: { message: 'Current password is incorrect' } };
    }
    if (await bcrypt.compare(next, row.password_hash)) {
      return { error: { message: 'Choose a password different from your old one.' } };
    }
    const hash = await bcrypt.hash(next, 10);
    await this.db.query('UPDATE public.users SET password_hash = $1 WHERE id = $2', [hash, userId]);
    return { error: null };
  }

  async requestReset(email: string, redirectTo: string): Promise<string | null> {
    const normalized = email.trim().toLowerCase();
    const res = await this.db.query<{ id: string }>('SELECT id FROM public.users WHERE email = $1', [normalized]);
    const user = res.rows[0];
    if (!user) return null;
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await this.db.query(
      `INSERT INTO public.password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + interval '1 hour')`,
      [user.id, tokenHash],
    );
    const url = new URL(redirectTo);
    url.searchParams.set('token', token);
    console.log(`[auth] password reset link for ${normalized}: ${url.toString()}`);
    return url.toString();
  }

  async resetPassword(token: string, password: string): Promise<{ session: SessionPayload | null; error: { message: string } | null }> {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const res = await this.db.query<{ id: string; user_id: string }>(
      `SELECT id, user_id FROM public.password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
      [tokenHash],
    );
    const row = res.rows[0];
    if (!row) return { session: null, error: { message: 'This reset link has expired. Request a new one.' } };
    const updated = await this.updatePassword(row.user_id, password);
    if (updated.error) return { session: null, error: updated.error };
    await this.db.query('UPDATE public.password_reset_tokens SET used_at = now() WHERE id = $1', [row.id]);
    const user = await this.userById(row.user_id);
    if (!user) return { session: null, error: { message: 'Auth session missing' } };
    return { session: this.sessionFor(user), error: null };
  }

  private emptyUser(): SessionPayload['user'] {
    return { id: '', email: '', user_metadata: { full_name: null }, identities: [] };
  }
}
