import "server-only";
import { createClient } from "@/lib/supabase/server";

/** The signed-in user, or null. */
export async function currentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, user: data.user } : null;
}

export function jsonError(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

/** Only same-site relative paths are allowed as a place to return to. */
export function safeRedirect(path: string | null | undefined, fallback = "/nastaveni") {
  return path && path.startsWith("/") && !path.startsWith("//") ? path : fallback;
}
