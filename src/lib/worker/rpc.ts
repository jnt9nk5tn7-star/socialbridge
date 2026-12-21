import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Calls one of the worker_* SQL functions and returns its rows. The worker talks to the database
 * only through these functions, so the same code runs against Supabase (service role) and,
 * in tests, against an in-memory Postgres.
 */
export type Rpc = <T = unknown>(fn: string, args: Record<string, unknown>) => Promise<T[]>;

export function supabaseRpc(client: SupabaseClient): Rpc {
  return async <T,>(fn: string, args: Record<string, unknown>) => {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw new Error(`${fn}: ${error.message}`);
    if (data == null) return [];
    return (Array.isArray(data) ? data : [data]) as T[];
  };
}
