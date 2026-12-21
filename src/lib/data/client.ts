import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type Db = SupabaseClient<Database>;

/** The signed-in user's client (RLS applies), unless a client is passed in. */
export async function db(client?: Db): Promise<Db> {
  return client ?? ((await createClient()) as unknown as Db);
}

export const MEDIA_BUCKET = "media";

/** Signed URLs for stored files, valid for an hour; missing paths map to "". */
export async function signedUrls(client: Db, paths: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  const out = new Map<string, string>();
  if (!unique.length) return out;
  const { data, error } = await client.storage.from(MEDIA_BUCKET).createSignedUrls(unique, 3600);
  if (error) throw new Error(`signed URLs: ${error.message}`);
  for (const item of data ?? []) if (item.path && item.signedUrl) out.set(item.path, item.signedUrl);
  return out;
}

/** The data of a query that must return something. */
export function check<R extends { data: unknown; error: { message: string } | null }>(res: R, what: string): NonNullable<R["data"]> {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  if (res.data == null) throw new Error(`${what}: no data`);
  return res.data as NonNullable<R["data"]>;
}

/** A write or a query whose data may be empty: only errors count. */
export function ok<R extends { data: unknown; error: { message: string } | null }>(res: R, what: string): R["data"] {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}
