"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { WORKSPACE_COOKIE } from "@/lib/session";

/**
 * Accepts the invitations sent to the signed-in user's address and opens the workspace of the
 * newest one. Optionally stores the name the person typed.
 */
export async function acceptInvitations(fullName?: string): Promise<{ error: string } | { workspaces: number }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "Odkaz z pozvánky vypršel. Požádej o novou pozvánku." };
  const { error } = await supabase.rpc("accept_my_invitations" as never);
  if (error) {
    console.error(error);
    return { error: "Pozvánku se nepodařilo přijmout. Zkus to prosím znovu." };
  }
  const name = fullName?.trim();
  if (name) await supabase.from("profiles").update({ full_name: name.slice(0, 120) }).eq("id", auth.user.id);

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id, created_at")
    .eq("user_id", auth.user.id)
    .is("suspended_at", null)
    .order("created_at", { ascending: false });
  const newest = memberships?.[0]?.workspace_id;
  if (newest) {
    (await cookies()).set(WORKSPACE_COOKIE, newest, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: true });
  }
  return { workspaces: memberships?.length ?? 0 };
}
