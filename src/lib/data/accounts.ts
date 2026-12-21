import "server-only";
import type { Network } from "@/lib/domain";
import { check, db, ok, type Db } from "./client";
import type { SocialAccountSummary } from "./types";

/** Connected profiles of a workspace (without tokens). */
export async function listSocialAccounts(workspaceId: string, client?: Db): Promise<SocialAccountSummary[]> {
  const c = await db(client);
  const rows = check(
    await c
      .from("social_accounts")
      .select("*")
      .eq("workspace_id", workspaceId)
      .neq("status", "revoked")
      .order("network")
      .order("name"),
    "accounts",
  );
  return rows.map((a) => ({
    id: a.id,
    network: a.network,
    kind: a.kind,
    name: a.name,
    handle: a.handle,
    avatarUrl: a.avatar_url,
    status: a.status,
    sandbox: a.sandbox,
    tokenExpiresAt: a.token_expires_at,
    lastPublishOkAt: a.last_publish_ok_at,
    lastAnalyticsSyncAt: a.last_analytics_sync_at,
    lastError: a.last_error,
  }));
}

/**
 * Networks whose access must be renewed, the same shape as demoAccountsNeedingRenewal: profiles
 * flagged by the worker, or whose token runs out within `withinDays` and cannot renew itself.
 */
export async function accountsNeedingRenewal(workspaceId: string, withinDays = 7, client?: Db): Promise<Network[]> {
  const accounts = await listSocialAccounts(workspaceId, client);
  const limit = Date.now() + withinDays * 86_400_000;
  const networks = accounts
    .filter((a) => a.status === "needs_reauth" || a.status === "error" || (a.tokenExpiresAt !== null && new Date(a.tokenExpiresAt).getTime() < limit && a.network === "instagram"))
    .map((a) => a.network);
  return [...new Set(networks)];
}

export async function disconnectSocialAccount(accountId: string, client?: Db) {
  ok(await (await db(client)).rpc("disconnect_social_account", { target_account: accountId }), "disconnect");
}
