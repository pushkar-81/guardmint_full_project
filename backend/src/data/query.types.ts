export type QueryAction = 'select' | 'insert' | 'update' | 'delete' | 'upsert';

export interface QueryFilter {
  column: string;
  value: unknown;
}

export interface QueryOrder {
  column: string;
  ascending?: boolean;
}

export interface DataQuery {
  table: string;
  action: QueryAction;
  columns?: string;
  filters?: QueryFilter[];
  orders?: QueryOrder[];
  values?: Record<string, unknown> | Record<string, unknown>[];
  onConflict?: string;
  ignoreDuplicates?: boolean;
  returning?: boolean;
  single?: 'single' | 'maybe' | null;
}

export interface QueryResult {
  data: unknown;
  error: { message: string } | null;
}
