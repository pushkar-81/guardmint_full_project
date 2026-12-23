import { Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, resolve } from 'node:path';
import { DbService } from '../db/db.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { Access } from '../data/access.js';

@Injectable()
export class StorageService {
  constructor(private readonly db: DbService) {}

  private root(): string {
    return resolve(process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads', 'evidence'));
  }

  private secret(): string {
    return process.env.JWT_SECRET ?? 'guardmint-dev-secret-change-me';
  }

  private safePath(storagePath: string): string {
    const cleaned = normalize(storagePath).replace(/^(\.\.(\/|\\|$))+/, '');
    if (!cleaned || cleaned.startsWith('..') || cleaned.includes('\0')) throw new Error('Invalid storage path');
    const full = resolve(this.root(), cleaned);
    if (!full.startsWith(this.root())) throw new Error('Invalid storage path');
    return full;
  }

  private orgOf(storagePath: string): string {
    return storagePath.split('/')[0] ?? '';
  }

  async upload(user: AuthUser, storagePath: string, bytes: Buffer, contentType: string): Promise<void> {
    const orgId = this.orgOf(storagePath);
    const access = new Access(this.db, user.id);
    if (!(await access.canOperate(orgId))) throw new Error('You need the operator or admin role');
    const full = this.safePath(storagePath);
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, bytes);
    await writeFile(`${full}.type`, contentType || 'application/octet-stream');
  }

  async remove(user: AuthUser, paths: string[]): Promise<void> {
    const access = new Access(this.db, user.id);
    for (const storagePath of paths) {
      const orgId = this.orgOf(storagePath);
      if (!(await access.canOperate(orgId))) throw new Error('You need the operator or admin role');
      const full = this.safePath(storagePath);
      await rm(full, { force: true });
      await rm(`${full}.type`, { force: true });
    }
  }

  async signedUrl(user: AuthUser, storagePath: string, expiresIn: number): Promise<string> {
    const orgId = this.orgOf(storagePath);
    const access = new Access(this.db, user.id);
    if (!(await access.isMember(orgId))) throw new Error('Not allowed');
    this.safePath(storagePath);
    const exp = Math.floor(Date.now() / 1000) + Math.max(1, expiresIn);
    const sig = this.sign(storagePath, exp);
    const base = process.env.PUBLIC_API_URL ?? `http://127.0.0.1:${process.env.PORT ?? 3001}`;
    return `${base}/storage/evidence/file?path=${encodeURIComponent(storagePath)}&exp=${exp}&sig=${sig}`;
  }

  async readSigned(storagePath: string, exp: number, sig: string): Promise<{ bytes: Buffer; contentType: string }> {
    if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) throw new Error('Link expired');
    const expected = this.sign(storagePath, exp);
    const a = Buffer.from(expected);
    const b = Buffer.from(sig);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new Error('Invalid link');
    const full = this.safePath(storagePath);
    const bytes = await readFile(full);
    let contentType = 'application/octet-stream';
    try {
      contentType = (await readFile(`${full}.type`, 'utf8')).trim() || contentType;
    } catch {
      // Content type sidecar is optional.
    }
    return { bytes, contentType };
  }

  private sign(storagePath: string, exp: number): string {
    return createHmac('sha256', this.secret()).update(`${storagePath}:${exp}`).digest('hex');
  }
}
