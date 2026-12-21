/**
 * Minimal database access used by the control plane. Queries are plain SQL with
 * $1..$n parameters, so the same code runs on postgres.js in production and on
 * PGlite in tests. JSON values are passed as strings and cast with ::jsonb.
 */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: readonly unknown[]): Promise<T[]>;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}

export async function one<T>(db: Db, text: string, params?: readonly unknown[]): Promise<T | null> {
  const rows = await db.query<T>(text, params);
  return rows[0] ?? null;
}

export function json(value: unknown): string {
  return JSON.stringify(value ?? null);
}
