"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { appUrl, confirmCandidates } from "@/lib/connectors/oauth";
import { ConnectorError } from "@/lib/connectors/errors";
import {
  DB_ROLE,
  canManage,
  networksOfScope,
  saveBrandStyle,
  saveNotificationEvents,
  savePublishingSettings,
  setRequiresApproval,
  setAccountPublishing,
  setAccountScope,
  disconnectSocialAccount,
  updateMember,
  type BrandStyle,
  type NotificationEvents,
} from "@/lib/data";
import { db } from "@/lib/data/client";
import { INVITE_SCOPES, ROLES, type InviteScope, type Role } from "@/lib/domain-settings";
import { NETWORKS, type Network } from "@/lib/domain";
import { isDemoMode, requireWorkspace } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/service";

/** Settings changes (N, S screens). Every action runs as the signed-in user; RLS and SQL checks decide. */

type Result = { error: string } | void;

const NO_RIGHTS = "Tohle může změnit jen vlastník nebo správce prostoru.";

async function admin() {
  if (isDemoMode()) throw new Error("demo");
  const session = await requireWorkspace();
  return { ...session, manager: canManage(session.workspace.role) };
}

function failed(e: unknown, fallback: string): { error: string } {
  console.error(e);
  const message = e instanceof Error ? e.message : "";
  if (/42501|cannot|only owners/i.test(message)) return { error: NO_RIGHTS };
  return { error: fallback };
}

const role = z.enum(ROLES);
const scope = z.enum(Object.keys(INVITE_SCOPES) as [InviteScope, ...InviteScope[]]);

// ---------------------------------------------------------------------------
// Team (N02–N09)
// ---------------------------------------------------------------------------

/** "Hotovo" in N06: the member's role and profiles. */
export async function saveMemberAccess(userId: string, input: { role: Role; scope: InviteScope }): Promise<Result> {
  const { workspace, manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  const parsed = z.object({ role, scope }).safeParse(input);
  if (!parsed.success) return { error: "Vyber roli a profily." };
  try {
    await updateMember({ workspaceId: workspace.id, userId, role: parsed.data.role, networks: networksOfScope(parsed.data.scope) });
  } catch (e) {
    return failed(e, "Změnu se nepodařilo uložit.");
  }
  revalidatePath("/nastaveni/uzivatele");
  redirect("/nastaveni/uzivatele");
}

/** "Pozastavit přístup" (N08) and "Obnovit přístup" (N09). */
export async function setMemberSuspended(userId: string, suspend: boolean): Promise<Result> {
  const { workspace, manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  try {
    await updateMember({ workspaceId: workspace.id, userId, suspend });
  } catch (e) {
    return failed(e, "Změnu se nepodařilo uložit.");
  }
  revalidatePath("/nastaveni/uzivatele");
  redirect("/nastaveni/uzivatele");
}

// ---------------------------------------------------------------------------
// Invitations (N03–N05, N13, N14)
// ---------------------------------------------------------------------------

const InviteInput = z.object({
  name: z.string().trim().max(120),
  email: z.string().trim().toLowerCase().email(),
  role,
  scope,
});

/** Sends the invitation e-mail through Supabase Auth; an existing account gets the access on its next sign-in. */
async function sendInviteEmail(email: string, name: string): Promise<string | null> {
  const service = createServiceClient();
  const { data, error } = await service.auth.admin.inviteUserByEmail(email, {
    data: name ? { full_name: name } : undefined,
    redirectTo: `${appUrl()}/prijmout-pozvanku`,
  });
  if (!error) return data.user?.id ?? null;
  if (error.code === "email_exists" || /already been registered/i.test(error.message)) return null;
  throw error;
}

/** "Odeslat pozvánku" (N04): saves the invitation, e-mails it and opens its confirmation (N14). */
export async function sendInvitation(input: { name: string; email: string; role: Role; scope: InviteScope }): Promise<Result> {
  const { workspace, user, manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  const parsed = InviteInput.safeParse(input);
  if (!parsed.success) return { error: "Zkontroluj e-mailovou adresu." };
  const { name, email } = parsed.data;
  if (email === user.email.toLowerCase()) return { error: "Sebe pozvat nemůžeš." };

  const c = await db();
  const id = crypto.randomUUID();
  const { error } = await c.from("workspace_invitations" as never).insert({
    id,
    workspace_id: workspace.id,
    email,
    full_name: name,
    role: DB_ROLE[parsed.data.role],
    networks: networksOfScope(parsed.data.scope),
    invited_by: user.id,
  } as never);
  if (error) {
    if (error.code === "23505") return { error: "Na tuhle adresu už pozvánka čeká." };
    return failed(new Error(error.message), "Pozvánku se nepodařilo uložit.");
  }
  try {
    const invitedUser = await sendInviteEmail(email, name);
    if (invitedUser) {
      await createServiceClient().from("workspace_invitations").update({ invited_user_id: invitedUser }).eq("id", id);
    }
  } catch (e) {
    await c.from("workspace_invitations" as never).delete().eq("id", id);
    return failed(e, "E-mail s pozvánkou se nepodařilo odeslat. Zkus to prosím znovu.");
  }
  revalidatePath("/nastaveni/uzivatele");
  redirect(`/nastaveni/uzivatele/pozvat/odeslano?id=${id}`);
}

/** "Připomenout pozvánku" (N05): sends the e-mail again. */
export async function remindInvitation(id: string): Promise<Result> {
  const { workspace, manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  const c = await db();
  const { data } = await c
    .from("workspace_invitations" as never)
    .select("email, full_name, send_count")
    .eq("id", id)
    .eq("workspace_id", workspace.id)
    .eq("status", "pending")
    .maybeSingle();
  const row = data as { email: string; full_name: string; send_count: number } | null;
  if (!row) return { error: "Pozvánka už neplatí." };
  try {
    await sendInviteEmail(row.email, row.full_name);
    await c
      .from("workspace_invitations" as never)
      .update({ sent_at: new Date().toISOString(), send_count: row.send_count + 1 } as never)
      .eq("id", id);
  } catch (e) {
    return failed(e, "E-mail se nepodařilo odeslat. Zkus to prosím za chvíli.");
  }
}

/** "Ano, zrušit pozvánku" (N13). The account made only for the invitation goes too, if it was never used. */
export async function cancelInvitation(id: string): Promise<Result> {
  const { workspace, manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  const c = await db();
  const { data, error } = await c
    .from("workspace_invitations" as never)
    .update({ status: "canceled" } as never)
    .eq("id", id)
    .eq("workspace_id", workspace.id)
    .eq("status", "pending")
    .select("invited_user_id")
    .maybeSingle();
  if (error) return failed(new Error(error.message), "Pozvánku se nepodařilo zrušit.");
  const invited = (data as { invited_user_id: string | null } | null)?.invited_user_id;
  if (invited) {
    try {
      const service = createServiceClient();
      const { data: u } = await service.auth.admin.getUserById(invited);
      const { count } = await service.from("workspace_members").select("user_id", { count: "exact", head: true }).eq("user_id", invited);
      if (u.user && !u.user.last_sign_in_at && !count) await service.auth.admin.deleteUser(invited);
    } catch (e) {
      console.error(e);
    }
  }
  revalidatePath("/nastaveni/uzivatele");
  redirect("/nastaveni/uzivatele");
}

// ---------------------------------------------------------------------------
// Brand profile (N12), publishing (N10), notifications (N11): saved as they change
// ---------------------------------------------------------------------------

export async function saveBrandProfile(style: BrandStyle): Promise<Result> {
  const { workspace, user, manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  const parsed = z.object({ address: z.enum(["ty", "vy"]), tone: z.enum(["friendly", "factual", "playful"]) }).safeParse(style);
  if (!parsed.success) return { error: "Neplatná volba." };
  try {
    await saveBrandStyle(workspace.id, user.id, parsed.data);
  } catch (e) {
    return failed(e, "Nastavení se nepodařilo uložit.");
  }
}

export async function savePublishing(settings: { rules: Record<string, boolean>; deadline: string; remind: string }): Promise<Result> {
  const { workspace, user, manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  const parsed = z
    .object({
      rules: z.object({ required: z.boolean(), batch: z.boolean(), recheck: z.boolean(), manual: z.boolean(), hint: z.boolean(), escalate: z.boolean() }),
      deadline: z.enum(["4", "12", "24"]),
      remind: z.enum(["1", "4", "24"]),
    })
    .safeParse(settings);
  if (!parsed.success) return { error: "Neplatná volba." };
  try {
    const { required, ...rules } = parsed.data.rules;
    await savePublishingSettings(workspace.id, user.id, { ...parsed.data, rules });
    if (required !== workspace.requiresApproval) await setRequiresApproval(workspace.id, required);
  } catch (e) {
    return failed(e, "Nastavení se nepodařilo uložit.");
  }
  revalidatePath("/nastaveni/publikovani");
}

export async function saveNotifications(events: NotificationEvents): Promise<Result> {
  const { workspace, user } = await admin();
  const parsed = z.record(z.string().max(40), z.object({ app: z.boolean(), mail: z.boolean() })).safeParse(events);
  if (!parsed.success) return { error: "Neplatná volba." };
  try {
    await saveNotificationEvents(workspace.id, user.id, parsed.data);
  } catch (e) {
    return failed(e, "Nastavení se nepodařilo uložit.");
  }
}

// ---------------------------------------------------------------------------
// Connected profiles (S07, S15–S20)
// ---------------------------------------------------------------------------

const isNetwork = (n: string): n is Network => (NETWORKS as readonly string[]).includes(n);

/** "Potvrdit připojení" (S07): connects the picked profile (or sets the access of one just connected). */
export async function confirmConnection(
  input: { network: string; state?: string; profile?: string; accountId?: string },
  resultsOnly: boolean,
): Promise<Result> {
  const { user, manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  if (!isNetwork(input.network)) return { error: "Neznámá síť." };
  let accountId = input.accountId;
  try {
    if (!accountId) {
      if (!input.state || !input.profile) return { error: "Vyber profil." };
      const [id] = await confirmCandidates(createServiceClient(), input.state, user.id, [input.profile]);
      accountId = id;
    }
    await setAccountScope(accountId, resultsOnly);
  } catch (e) {
    if (e instanceof ConnectorError) return { error: "Přihlášení k síti vypršelo. Začni prosím znovu výběrem sítě." };
    return failed(e, "Profil se nepodařilo připojit.");
  }
  revalidatePath("/nastaveni/site");
  redirect(`/nastaveni/site/pripojit/${input.network}/hotovo?ucet=${accountId}`);
}

/** "Uložit oprávnění" (S17). */
export async function saveAccountScope(accountId: string, resultsOnly: boolean): Promise<Result> {
  const { manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  try {
    await setAccountScope(accountId, resultsOnly);
  } catch (e) {
    return failed(e, "Oprávnění se nepodařilo uložit.");
  }
  revalidatePath("/nastaveni/site");
  redirect("/nastaveni/site");
}

/** "Pozastavit publikaci" (S15) and "Obnovit publikaci" (S20). */
export async function setPublishingPaused(network: string, accountId: string, paused: boolean): Promise<Result> {
  const { manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  try {
    await setAccountPublishing(accountId, paused);
  } catch (e) {
    return failed(e, "Změnu se nepodařilo uložit.");
  }
  revalidatePath("/nastaveni/site");
  redirect(paused ? `/nastaveni/site/${network}/pozastaveno` : `/nastaveni/site/${network}`);
}

/** "Odpojit tento účet" (S18). */
export async function disconnectAccount(network: string, accountId: string): Promise<Result> {
  const { manager } = await admin();
  if (!manager) return { error: NO_RIGHTS };
  try {
    await disconnectSocialAccount(accountId);
  } catch (e) {
    return failed(e, "Účet se nepodařilo odpojit.");
  }
  revalidatePath("/nastaveni/site");
  redirect(`/nastaveni/site/${network}/ucet/odpojeno?profil=${accountId}`);
}
