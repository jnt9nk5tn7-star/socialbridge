import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { countryOf } from "@/lib/countries";
import { NETWORKS, type Network } from "@/lib/domain";
import {
  INVITE_SCOPES,
  type AccountStatus,
  type BrandWorkspace,
  type InviteScope,
  type Role,
  type SocialAccount,
  type TeamMember,
  type Tone,
} from "@/lib/domain-settings";
import { check, db, ok, type Db } from "./client";

/**
 * Settings screens (N01–N14, S01–S20) on the workspace's own data, in the shapes the screens
 * already take. Tables of migration 20261220141800 are not in the generated types yet: they go
 * through an untyped client.
 */

const untyped = (c: Db) => c as unknown as SupabaseClient;

// ---------------------------------------------------------------------------
// Workspace ("Sever Outdoor / Čeština / Praha, SEČ")
// ---------------------------------------------------------------------------

const LANGUAGE: Record<string, string> = { CZ: "Čeština", SK: "Slovenčina", PL: "Polština", DE: "Němčina", AT: "Němčina" };

export function brandOf(workspace: { name: string; countryCode: string }): BrandWorkspace {
  const country = countryOf(workspace.countryCode);
  return {
    name: workspace.name,
    shortName: workspace.name.split(/\s+/)[0] ?? workspace.name,
    language: LANGUAGE[workspace.countryCode] ?? "Čeština",
    timezone: `${country.city}, SEČ`,
  };
}

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

export type DbRole = "owner" | "admin" | "editor" | "approver" | "publisher" | "analyst";

/** The screens' roles over the database ones: the owner shows as "Správce", an editor as "Autor". */
export const UI_ROLE: Record<DbRole, Role> = {
  owner: "admin",
  admin: "admin",
  editor: "author",
  approver: "approver",
  publisher: "publisher",
  analyst: "analyst",
};

export const DB_ROLE: Record<Role, Exclude<DbRole, "owner">> = {
  admin: "admin",
  author: "editor",
  approver: "approver",
  publisher: "publisher",
  analyst: "analyst",
};

export function canManage(role: string) {
  return role === "owner" || role === "admin";
}

/** Who may create and edit posts (public.can_edit_content): approvers and analysts may not. */
export function canEditContent(role: string) {
  return role === "owner" || role === "admin" || role === "editor" || role === "publisher";
}

/** The choice of profiles that matches a list of networks (none = all). */
export function scopeOfNetworks(networks: readonly string[]): InviteScope {
  if (!networks.length) return "vse";
  return networks.includes("linkedin") ? "linkedin" : "meta";
}

export function networksOfScope(scope: InviteScope): Network[] {
  return [...INVITE_SCOPES[scope]];
}

const TONES: Tone[] = ["espresso", "lilac", "mint", "sand", "hint"];

function toneOf(id: string, stored?: string | null): Tone {
  if (stored && (TONES as string[]).includes(stored)) return stored as Tone;
  return TONES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
}

export function initialsOfName(name: string, email = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (email[0] ?? "?").toUpperCase();
}

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------

export type LiveMember = TeamMember & { owner: boolean };

type TeamRow = {
  user_id: string;
  full_name: string;
  email: string;
  avatar_tone: string | null;
  role: DbRole;
  networks: Network[] | null;
  suspended_at: string | null;
};

/** "N02 / Uživatelé": everyone in the workspace, the owner first; `meId` marks the signed-in user. */
export async function listTeam(workspaceId: string, meId: string, client?: Db): Promise<LiveMember[]> {
  const c = untyped(await db(client));
  const rows = check(await c.rpc("workspace_team", { target_workspace: workspaceId }), "team") as TeamRow[];
  return rows.map((r) => {
    const name = r.full_name.trim() || r.email;
    return {
      id: r.user_id,
      name,
      email: r.email,
      initials: initialsOfName(r.full_name, r.email),
      tone: r.user_id === meId ? "espresso" : toneOf(r.user_id, r.avatar_tone),
      role: UI_ROLE[r.role] ?? "author",
      networks: r.networks ?? [],
      status: r.suspended_at ? "paused" : "active",
      isMe: r.user_id === meId,
      owner: r.role === "owner",
    };
  });
}

export async function updateMember(
  params: { workspaceId: string; userId: string; role?: Role; networks?: Network[]; suspend?: boolean },
  client?: Db,
) {
  const c = untyped(await db(client));
  ok(
    await c.rpc("update_workspace_member", {
      target_workspace: params.workspaceId,
      target_user: params.userId,
      new_role: params.role ? DB_ROLE[params.role] : null,
      new_networks: params.networks ?? null,
      suspend: params.suspend ?? null,
    }),
    "update member",
  );
}

// ---------------------------------------------------------------------------
// Invitations
// ---------------------------------------------------------------------------

export type PendingInvitation = {
  id: string;
  name: string;
  firstName: string;
  email: string;
  initials: string;
  role: Role;
  scope: InviteScope;
  feminine: boolean;
  sentAt: string;
  /** false when the address already had an account: the invitation is accepted on its next sign-in. */
  emailed: boolean;
};

type InvitationRow = {
  id: string;
  email: string;
  full_name: string;
  role: DbRole;
  networks: Network[] | null;
  sent_at: string;
  invited_user_id: string | null;
};

function toInvitation(r: InvitationRow): PendingInvitation {
  const name = r.full_name.trim() || r.email;
  const first = r.full_name.trim().split(/\s+/)[0] || r.email;
  const last = r.full_name.trim().split(/\s+/).pop() ?? "";
  return {
    id: r.id,
    name,
    firstName: first,
    email: r.email,
    initials: initialsOfName(r.full_name, r.email),
    role: UI_ROLE[r.role] ?? "author",
    scope: scopeOfNetworks(r.networks ?? []),
    feminine: /á$/i.test(last),
    sentAt: r.sent_at,
    emailed: r.invited_user_id !== null,
  };
}

const INVITATION_COLUMNS = "id, email, full_name, role, networks, sent_at, invited_user_id";

export async function listPendingInvitations(workspaceId: string, client?: Db): Promise<PendingInvitation[]> {
  const c = untyped(await db(client));
  const rows = check(
    await c.from("workspace_invitations").select(INVITATION_COLUMNS).eq("workspace_id", workspaceId).eq("status", "pending").order("created_at"),
    "invitations",
  ) as InvitationRow[];
  return rows.map(toInvitation);
}

export async function getPendingInvitation(workspaceId: string, id: string, client?: Db): Promise<PendingInvitation | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const c = untyped(await db(client));
  const row = ok(
    await c.from("workspace_invitations").select(INVITATION_COLUMNS).eq("workspace_id", workspaceId).eq("id", id).eq("status", "pending").maybeSingle(),
    "invitation",
  ) as InvitationRow | null;
  return row ? toInvitation(row) : null;
}

// ---------------------------------------------------------------------------
// Connected profiles
// ---------------------------------------------------------------------------

export type LiveAccount = SocialAccount & {
  name: string;
  sandbox: boolean;
  resultsOnly: boolean;
  connectedBy: string | null;
  connectedAt: string;
  externalId: string;
};

type AccountRow = {
  id: string;
  network: Network;
  external_id: string;
  name: string;
  handle: string | null;
  status: "active" | "needs_reauth" | "revoked" | "error";
  sandbox: boolean;
  publishing_paused_at: string | null;
  results_only: boolean;
  connected_by: string | null;
  connected_at: string;
};

function displayHandle(network: Network, name: string, handle: string | null) {
  if (!handle) return name;
  if (network === "instagram" || network === "tiktok") return handle.startsWith("@") ? handle : `@${handle}`;
  return name;
}

/**
 * "S01 / Sítě a účty": connected profiles of the workspace. The first profile of a network is
 * its main one (S11–S14); later ones are "další účet" (S17), with their id as `profile`.
 */
export async function listAccounts(workspaceId: string, brand: string, client?: Db): Promise<LiveAccount[]> {
  const c = untyped(await db(client));
  const rows = check(
    await c
      .from("social_accounts")
      .select("id, network, external_id, name, handle, status, sandbox, publishing_paused_at, results_only, connected_by, connected_at")
      .eq("workspace_id", workspaceId)
      .neq("status", "revoked")
      .order("connected_at"),
    "accounts",
  ) as AccountRow[];
  const seen = new Set<Network>();
  const accounts = rows.map((r): LiveAccount => {
    const primary = !seen.has(r.network);
    seen.add(r.network);
    const status: AccountStatus =
      r.status === "needs_reauth" || r.status === "error" ? "renew" : r.publishing_paused_at ? "paused" : "connected";
    return {
      id: r.id,
      network: r.network,
      handle: displayHandle(r.network, r.name, r.handle),
      access: r.results_only ? "Pouze výsledky" : "Publikace a výsledky",
      status,
      brand,
      primary,
      profile: r.id,
      name: r.name,
      sandbox: r.sandbox,
      resultsOnly: r.results_only,
      connectedBy: r.connected_by,
      connectedAt: r.connected_at,
      externalId: r.external_id,
    };
  });
  return accounts.sort((a, b) => NETWORKS.indexOf(a.network) - NETWORKS.indexOf(b.network) || Number(b.primary) - Number(a.primary));
}

export async function setAccountPublishing(accountId: string, paused: boolean, client?: Db) {
  ok(await untyped(await db(client)).rpc("set_social_account_publishing", { target_account: accountId, paused }), "pause publishing");
}

export async function setAccountScope(accountId: string, resultsOnly: boolean, client?: Db) {
  ok(await untyped(await db(client)).rpc("set_social_account_scope", { target_account: accountId, results_only: resultsOnly }), "account scope");
}

export type UpcomingPost = { title: string; at: string; format: string };

/** The next post waiting to go out on a profile ("video „Po práci na stěnu“ dnes v 17:30"). */
export async function nextPostOn(accountId: string, client?: Db): Promise<UpcomingPost | null> {
  const c = untyped(await db(client));
  const row = ok(
    await c
      .from("publications")
      .select("scheduled_at, posts(title), post_variants(format)")
      .eq("social_account_id", accountId)
      .eq("status", "queued")
      .order("scheduled_at")
      .limit(1)
      .maybeSingle(),
    "next post",
  ) as { scheduled_at: string; posts: { title: string } | null; post_variants: { format: string } | null } | null;
  return row ? { title: row.posts?.title ?? "", at: row.scheduled_at, format: row.post_variants?.format ?? "photo" } : null;
}

// ---------------------------------------------------------------------------
// Brand profile, publishing rules, notifications
// ---------------------------------------------------------------------------

export type BrandStyle = { address: "ty" | "vy"; tone: "friendly" | "factual" | "playful" };

export async function getBrandStyle(workspaceId: string, client?: Db): Promise<BrandStyle> {
  const c = untyped(await db(client));
  const row = ok(await c.from("workspace_brand_profiles").select("address, tone").eq("workspace_id", workspaceId).maybeSingle(), "brand profile");
  return (row as BrandStyle | null) ?? { address: "ty", tone: "friendly" };
}

export async function saveBrandStyle(workspaceId: string, userId: string, style: BrandStyle, client?: Db) {
  const c = untyped(await db(client));
  ok(await c.from("workspace_brand_profiles").upsert({ workspace_id: workspaceId, ...style, updated_by: userId }), "save brand profile");
}

export type PublishingSettings = {
  rules: { batch: boolean; recheck: boolean; manual: boolean; hint: boolean; escalate: boolean };
  deadline: "4" | "12" | "24";
  remind: "1" | "4" | "24";
};

export const DEFAULT_PUBLISHING: PublishingSettings = {
  rules: { batch: true, recheck: true, manual: true, hint: true, escalate: false },
  deadline: "12",
  remind: "1",
};

type PublishingRow = {
  approve_per_network: boolean;
  recheck_after_edit: boolean;
  confirm_manual: boolean;
  suggest_time: boolean;
  escalate_overdue: boolean;
  approval_deadline_hours: number;
  reminder_hours: number;
};

export async function getPublishingSettings(workspaceId: string, client?: Db): Promise<PublishingSettings> {
  const c = untyped(await db(client));
  const row = ok(await c.from("workspace_publishing_settings").select("*").eq("workspace_id", workspaceId).maybeSingle(), "publishing") as PublishingRow | null;
  if (!row) return DEFAULT_PUBLISHING;
  return {
    rules: {
      batch: row.approve_per_network,
      recheck: row.recheck_after_edit,
      manual: row.confirm_manual,
      hint: row.suggest_time,
      escalate: row.escalate_overdue,
    },
    deadline: String(row.approval_deadline_hours) as PublishingSettings["deadline"],
    remind: String(row.reminder_hours) as PublishingSettings["remind"],
  };
}

export async function savePublishingSettings(workspaceId: string, userId: string, s: PublishingSettings, client?: Db) {
  const c = untyped(await db(client));
  ok(
    await c.from("workspace_publishing_settings").upsert({
      workspace_id: workspaceId,
      approve_per_network: s.rules.batch,
      recheck_after_edit: s.rules.recheck,
      confirm_manual: s.rules.manual,
      suggest_time: s.rules.hint,
      escalate_overdue: s.rules.escalate,
      approval_deadline_hours: Number(s.deadline),
      reminder_hours: Number(s.remind),
      updated_by: userId,
    }),
    "save publishing",
  );
}

/** "Schválení před vydáním": whether posts need an approval before they are scheduled (public.schedule_post). */
export async function setRequiresApproval(workspaceId: string, required: boolean, client?: Db) {
  const c = await db(client);
  ok(await c.from("workspaces").update({ requires_approval: required }).eq("id", workspaceId), "requires approval");
}

export type NotificationEvents = Record<string, { app: boolean; mail: boolean }>;

export async function getNotificationEvents(workspaceId: string, userId: string, client?: Db): Promise<NotificationEvents | null> {
  const c = untyped(await db(client));
  const row = ok(
    await c.from("notification_settings").select("events").eq("workspace_id", workspaceId).eq("user_id", userId).maybeSingle(),
    "notifications",
  ) as { events: NotificationEvents } | null;
  return row?.events ?? null;
}

export async function saveNotificationEvents(workspaceId: string, userId: string, events: NotificationEvents, client?: Db) {
  const c = untyped(await db(client));
  ok(await c.from("notification_settings").upsert({ workspace_id: workspaceId, user_id: userId, events }), "save notifications");
}

/** One profile by id, also a disconnected one ("S19 / Účet odpojen"). */
export async function getAccountById(workspaceId: string, id: string, brand: string, client?: Db): Promise<LiveAccount | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const c = untyped(await db(client));
  const r = ok(
    await c
      .from("social_accounts")
      .select("id, network, external_id, name, handle, status, sandbox, publishing_paused_at, results_only, connected_by, connected_at")
      .eq("workspace_id", workspaceId)
      .eq("id", id)
      .maybeSingle(),
    "account",
  ) as AccountRow | null;
  if (!r) return null;
  return {
    id: r.id,
    network: r.network,
    handle: displayHandle(r.network, r.name, r.handle),
    access: r.results_only ? "Pouze výsledky" : "Publikace a výsledky",
    status: r.status === "needs_reauth" || r.status === "error" ? "renew" : r.publishing_paused_at ? "paused" : "connected",
    brand,
    primary: false,
    profile: r.id,
    name: r.name,
    sandbox: r.sandbox,
    resultsOnly: r.results_only,
    connectedBy: r.connected_by,
    connectedAt: r.connected_at,
    externalId: r.external_id,
  };
}
