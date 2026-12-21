import "server-only";
import { COUNTRIES } from "@/lib/countries";
import type { Tone, Workspace, WorkspaceMember } from "@/lib/domain-settings";
import type { WorkspaceRole } from "@/lib/supabase/database.types";
import type { SessionWorkspace } from "@/lib/session";
import { check, db, ok, type Db } from "./client";

const TONES: Tone[] = ["hint", "sand", "lilac", "mint", "espresso"];

const ROLE_NAME: Record<WorkspaceRole, string> = { owner: "Vlastník", admin: "Správce", editor: "Autor", approver: "Schvalovatel" };

function toneOf(id: string) {
  return TONES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase();
}

/**
 * The user's workspaces in the shape of "P01 / Pracovní prostory": connected profiles and the
 * people with access. `currentId` marks the one the app is in.
 */
export async function listWorkspaceCards(workspaces: SessionWorkspace[], currentId: string | null, client?: Db): Promise<Workspace[]> {
  if (!workspaces.length) return [];
  const c = await db(client);
  const ids = workspaces.map((w) => w.id);
  const [accounts, members] = await Promise.all([
    c.from("social_accounts").select("workspace_id, network, name").in("workspace_id", ids).neq("status", "revoked").order("network"),
    c.from("workspace_members").select("workspace_id, user_id, role, suspended_at").in("workspace_id", ids).order("created_at"),
  ]);
  const accountRows = check(accounts, "accounts") as unknown as { workspace_id: string; network: Workspace["profiles"][number]["network"]; name: string }[];
  const memberRows = check(members, "members") as unknown as { workspace_id: string; user_id: string; role: WorkspaceRole; suspended_at: string | null }[];
  const userIds = [...new Set(memberRows.map((m) => m.user_id))];
  const profiles = userIds.length
    ? (check(await c.from("profiles").select("id, full_name").in("id", userIds), "profiles") as unknown as { id: string; full_name: string }[])
    : [];

  return workspaces.map((w) => {
    const country = COUNTRIES[w.countryCode] ?? { name: w.countryCode, city: "", timeZone: w.timeZone };
    const people: WorkspaceMember[] = memberRows
      .filter((m) => m.workspace_id === w.id && !m.suspended_at)
      .map((m) => {
        const name = profiles.find((p) => p.id === m.user_id)?.full_name?.trim() || "Člen týmu";
        return { name, initials: initials(name), tone: toneOf(m.user_id), role: ROLE_NAME[m.role], status: "active" };
      });
    return {
      id: w.id,
      name: w.name,
      code: w.countryCode,
      tone: toneOf(w.id),
      country: country.name,
      city: country.city,
      profiles: accountRows.filter((a) => a.workspace_id === w.id).map((a) => ({ network: a.network, name: a.name })),
      members: people,
      current: w.id === currentId,
      myRole: ROLE_NAME[w.role],
    };
  });
}

/** "sever-polsko" from "Sever Polsko"; a short random tail keeps it unique. */
export function slugFor(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  const tail = crypto.randomUUID().slice(0, 6);
  return base ? `${base}-${tail}` : `prostor-${tail}`;
}

/**
 * Creates a workspace owned by the signed-in user (a trigger adds them as owner). The id is made
 * here because the new row is not readable until that trigger has run.
 */
export async function createWorkspace(params: { name: string; countryCode: string; userId: string }, client?: Db): Promise<string> {
  const c = await db(client);
  const id = crypto.randomUUID();
  const country = COUNTRIES[params.countryCode] ?? COUNTRIES.CZ;
  ok(
    await c.from("workspaces").insert({
      id,
      name: params.name,
      slug: slugFor(params.name),
      country_code: params.countryCode in COUNTRIES ? params.countryCode : "CZ",
      time_zone: country.timeZone,
      created_by: params.userId,
    }),
    "create workspace",
  );
  return id;
}
