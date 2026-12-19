import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

/**
 * Supabase with the service role: bypasses RLS. Only for route handlers that act for the server
 * (OAuth callbacks, cron) and the worker; never import it into a Client Component.
 */
export function createServiceClient() {
  const { url } = supabaseEnv();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Chybí SUPABASE_SECRET_KEY (jen na serveru).");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
