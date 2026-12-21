import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NETWORKS, type Network } from "@/lib/domain";
import { ConnectorError } from "./errors";
import { pkcePair, randomToken } from "./pkce";
import { connectorFor, connectorPlan } from "./registry";
import { encryptSecret } from "./secrets";
import type { BusinessProfile } from "./types";

/** A profile offered after sign-in, with its tokens sealed; shown to the user without them. */
type Candidate = Omit<BusinessProfile, "tokens"> & {
  tokens: { access: string; refresh: string | null; expiresAt: string | null; refreshExpiresAt: string | null; scopes: string[] };
};

export type CandidateView = Omit<Candidate, "tokens">;

export function isNetwork(value: string): value is Network {
  return (NETWORKS as readonly string[]).includes(value);
}

export function appUrl(env = process.env) {
  return (env.NEXT_PUBLIC_APP_URL ?? env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function callbackUrl(network: Network) {
  return `${appUrl()}/api/connections/${network}/callback`;
}

/** Step 1: remembers the attempt and returns the network's sign-in URL. */
export async function startConnection(
  service: SupabaseClient,
  params: { workspaceId: string; network: Network; userId: string; redirectTo: string },
): Promise<string> {
  const connector = connectorFor(params.network);
  const state = randomToken(24);
  const { verifier, challenge } = pkcePair();
  const { error } = await service.from("oauth_states").insert({
    state,
    workspace_id: params.workspaceId,
    network: params.network,
    user_id: params.userId,
    code_verifier: verifier,
    redirect_to: params.redirectTo,
  });
  if (error) throw new Error(`oauth state: ${error.message}`);
  return connector.authorizationUrl({ state, redirectUri: callbackUrl(params.network), codeChallenge: challenge });
}

type StateRow = {
  state: string;
  workspace_id: string;
  network: Network;
  user_id: string;
  code_verifier: string;
  redirect_to: string | null;
  candidates: Candidate[] | null;
  expires_at: string;
};

async function loadState(service: SupabaseClient, state: string): Promise<StateRow> {
  const { data, error } = await service.from("oauth_states").select("*").eq("state", state).maybeSingle();
  if (error) throw new Error(`oauth state: ${error.message}`);
  if (!data || new Date(data.expires_at).getTime() < Date.now()) {
    throw new ConnectorError("auth_expired", "Přihlášení vypršelo, zkus profil připojit znovu.");
  }
  return data as StateRow;
}

/**
 * Step 2 (callback): exchanges the code, keeps the offered business profiles. When the network
 * offers exactly one profile of the kind asked for, it is connected right away.
 */
export async function finishConnection(
  service: SupabaseClient,
  params: { state: string; code: string },
): Promise<{ redirectTo: string; connected: number; pendingState: string | null }> {
  const row = await loadState(service, params.state);
  const connector = connectorFor(row.network);
  const profiles = await connector.connect({ code: params.code, redirectUri: callbackUrl(row.network), codeVerifier: row.code_verifier });
  const candidates: Candidate[] = profiles.map((p) => ({
    ...p,
    tokens: {
      access: encryptSecret(p.tokens.accessToken),
      refresh: p.tokens.refreshToken ? encryptSecret(p.tokens.refreshToken) : null,
      expiresAt: p.tokens.expiresAt?.toISOString() ?? null,
      refreshExpiresAt: p.tokens.refreshExpiresAt?.toISOString() ?? null,
      scopes: p.tokens.scopes ?? [],
    },
  }));
  const redirectTo = row.redirect_to ?? "/nastaveni";
  const ofNetwork = candidates.filter((c) => c.network === row.network);

  if (candidates.length === 1 && ofNetwork.length === 1) {
    await saveCandidates(service, row, ofNetwork);
    await service.from("oauth_states").delete().eq("state", row.state);
    return { redirectTo, connected: 1, pendingState: null };
  }
  const { error } = await service
    .from("oauth_states")
    .update({ candidates, expires_at: new Date(Date.now() + 30 * 60_000).toISOString() })
    .eq("state", row.state);
  if (error) throw new Error(`oauth state: ${error.message}`);
  return { redirectTo, connected: 0, pendingState: row.state };
}

/** The profiles waiting to be picked (for the selection screen), only for the user who signed in. */
export async function pendingCandidates(service: SupabaseClient, state: string, userId: string) {
  const row = await loadState(service, state);
  if (row.user_id !== userId) throw new ConnectorError("auth_expired", "Tohle připojení patří jinému uživateli.");
  return {
    workspaceId: row.workspace_id,
    network: row.network,
    redirectTo: row.redirect_to,
    candidates: (row.candidates ?? []).map((c): CandidateView => ({
      network: c.network,
      kind: c.kind,
      externalId: c.externalId,
      name: c.name,
      handle: c.handle,
      avatarUrl: c.avatarUrl,
    })),
  };
}

/** Step 3: connects the profiles the user picked. */
export async function confirmCandidates(service: SupabaseClient, state: string, userId: string, externalIds: string[]) {
  const row = await loadState(service, state);
  if (row.user_id !== userId) throw new ConnectorError("auth_expired", "Tohle připojení patří jinému uživateli.");
  const chosen = (row.candidates ?? []).filter((c) => externalIds.includes(`${c.network}:${c.externalId}`) || externalIds.includes(c.externalId));
  if (!chosen.length) throw new ConnectorError("invalid_content", "Vyber aspoň jeden profil.");
  const ids = await saveCandidates(service, row, chosen);
  await service.from("oauth_states").delete().eq("state", row.state);
  return ids;
}

async function saveCandidates(service: SupabaseClient, row: StateRow, candidates: Candidate[]): Promise<string[]> {
  const ids: string[] = [];
  for (const c of candidates) {
    const plan = connectorPlan(c.network);
    const { data, error } = await service.rpc("connect_social_account", {
      p_workspace: row.workspace_id,
      p_network: c.network,
      p_kind: c.kind,
      p_external_id: c.externalId,
      p_name: c.name,
      p_handle: c.handle ?? null,
      p_avatar_url: c.avatarUrl ?? null,
      p_sandbox: plan.sandbox,
      p_connector: plan.kind,
      p_scopes: c.tokens.scopes,
      p_connected_by: row.user_id,
      p_access_token_enc: c.tokens.access,
      p_refresh_token_enc: c.tokens.refresh,
      p_token_expires_at: c.tokens.expiresAt,
      p_refresh_expires_at: c.tokens.refreshExpiresAt,
    });
    if (error) throw new Error(`connect ${c.network}: ${error.message}`);
    ids.push(data as string);
  }
  return ids;
}

