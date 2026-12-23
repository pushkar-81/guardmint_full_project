import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool, types } = pg;

// Keep dates and timestamps as the strings the frontend already expects.
types.setTypeParser(1082, (value) => value);
types.setTypeParser(1114, (value) => value);
types.setTypeParser(1184, (value) => value);

@Injectable()
export class DbService implements OnModuleInit, OnModuleDestroy {
  readonly pool: pg.Pool;

  constructor() {
    this.pool = new Pool({
      connectionString:
        process.env.DATABASE_URL ?? 'postgres://guardmint:guardmint@127.0.0.1:5432/guardmint',
    });
  }

  async onModuleInit(): Promise<void> {
    await this.migrate();
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  query<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params?: unknown[]) {
    return this.pool.query<T>(text, params);
  }

  async migrate(): Promise<void> {
    const sqlDir = this.sqlDir();
    const schema = await readFile(join(sqlDir, 'schema.sql'), 'utf8');
    const seed = await readFile(join(sqlDir, 'seed.sql'), 'utf8');
    await this.pool.query(schema);
    await this.pool.query(seed);
  }

  private sqlDir(): string {
    const here = dirname(fileURLToPath(import.meta.url));
    // dist/db -> repo/sql, or src/db during ts execution via nest which still emits to dist.
    return join(here, '..', '..', 'sql');
  }
}
