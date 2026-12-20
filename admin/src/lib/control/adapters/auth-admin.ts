import { createClient } from "@supabase/supabase-js";
import type { AuthAdmin } from "../ports";

/** Supabase Auth admin API of one project (service role key). */
export function supabaseAuthAdmin(url: string, serviceRoleKey: string): AuthAdmin {
  const client = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    async inviteUser(email, redirectTo) {
      const { data, error } = await client.auth.admin.inviteUserByEmail(email, { redirectTo });
      if (error || !data.user) throw new Error(`Pozvánku pro ${email} nejde odeslat: ${error?.message ?? "bez uživatele"}`);
      return data.user.id;
    },
  };
}
