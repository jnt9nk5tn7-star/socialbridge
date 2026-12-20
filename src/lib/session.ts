import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { WorkspaceRole } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

/** The workspace the app shows, chosen in "Pracovní prostory"; the first one when unset. */
export const WORKSPACE_COOKIE = "sb-workspace";

/**
 * DEMO_MODE=1 runs the app on the prototype's sample data without signing in (for showing the
 * design). Anywhere else the app is live: it needs a session and shows only the user's own data.
 */
export function isDemoMode() {
  return process.env.DEMO_MODE === "1";
}

export type SessionUser = { id: string; email: string; name: string; initials: string };

export type SessionWorkspace = {
  id: string;
  name: string;
  slug: string;
  countryCode: string;
  timeZone: string;
  role: WorkspaceRole;
  requiresApproval: boolean;
  createdAt: string;
};

export type Session = {
  user: SessionUser;
  workspaces: SessionWorkspace[];
  /** null until the user creates (or is invited to) a workspace. */
  workspace: SessionWorkspace | null;
};

export function initialsOf(name: string, email = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (email[0] ?? "?").toUpperCase();
}

type MembershipRow = {
  role: WorkspaceRole;
  workspaces: {
    id: string;
    name: string;
    slug: string;
    country_code: string;
    time_zone: string;
    requires_approval: boolean;
    suspended_at: string | null;
    created_at: string;
  } | null;
};

/** The signed-in user and their workspaces, once per request. null = not signed in. */
export const getSession = cache(async (): Promise<Session | null> => {
  // Per request: the auth client reads the clock (token expiry), which prerendering forbids.
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: memberships, error }, cookieStore] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("workspace_members")
      .select("role, workspaces(id, name, slug, country_code, time_zone, requires_approval, suspended_at, created_at)")
      .eq("user_id", user.id)
      .is("suspended_at", null),
    cookies(),
  ]);
  if (error) throw new Error(`workspaces: ${error.message}`);

  const email = user.email ?? "";
  const name = profile?.full_name?.trim() || String(user.user_metadata?.full_name ?? "").trim() || email;
  const workspaces = ((memberships ?? []) as unknown as MembershipRow[])
    .flatMap((m) =>
      m.workspaces && !m.workspaces.suspended_at
        ? [
            {
              id: m.workspaces.id,
              name: m.workspaces.name,
              slug: m.workspaces.slug,
              countryCode: m.workspaces.country_code,
              timeZone: m.workspaces.time_zone,
              role: m.role,
              requiresApproval: m.workspaces.requires_approval,
              createdAt: m.workspaces.created_at,
            },
          ]
        : [],
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const chosen = cookieStore.get(WORKSPACE_COOKIE)?.value;
  const workspace = workspaces.find((w) => w.id === chosen) ?? workspaces[0] ?? null;
  return { user: { id: user.id, email, name, initials: initialsOf(name, email) }, workspaces, workspace };
});

/** For pages inside a workspace: signs in first, and a new account sets up its first workspace. */
export async function requireWorkspace(): Promise<Session & { workspace: SessionWorkspace }> {
  const session = await getSession();
  if (!session) redirect("/prihlaseni");
  if (!session.workspace) redirect("/prostory/novy");
  return session as Session & { workspace: SessionWorkspace };
}

/** For pages outside a workspace (the workspace overview and its setup). */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/prihlaseni");
  return session;
}

/** Today (YYYY-MM-DD) in a time zone. */
export function todayIn(timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
}
