import "server-only";
import postgres from "postgres";
import { env } from "@/lib/env";
import type { Db } from "./types";

type Sql = postgres.Sql | postgres.TransactionSql;

function wrap(sql: Sql): Db {
  return {
    async query<T>(text: string, params: readonly unknown[] = []) {
      const rows = await sql.unsafe(text, params as postgres.ParameterOrJSON<never>[]);
      return rows as unknown as T[];
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      if ("savepoint" in sql) {
        return (await sql.savepoint((tx) => fn(wrap(tx)))) as T;
      }
      return (await (sql as postgres.Sql).begin((tx) => fn(wrap(tx)))) as T;
    },
  };
}

let instance: Db | null = null;

/** Control plane database (shared Supabase project, schema "control"). */
export function getDb(): Db {
  if (!instance) {
    // prepare: false keeps it compatible with the Supabase transaction pooler
    instance = wrap(postgres(env().DATABASE_URL, { prepare: false, max: 5 }));
  }
  return instance;
}
