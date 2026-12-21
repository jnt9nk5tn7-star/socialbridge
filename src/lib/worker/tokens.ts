import { asConnectorError } from "@/lib/connectors/errors";
import type { AccountRef, Connector, TokenSet } from "@/lib/connectors/types";
import type { WorkerDeps } from "./deps";
import type { AccountPayload } from "./types";

export function accountRef(a: AccountPayload): AccountRef {
  return { id: a.id, network: a.network, kind: a.kind, externalId: a.external_id, name: a.name, handle: a.handle, sandbox: a.sandbox };
}

export function tokensOf(a: AccountPayload, deps: WorkerDeps): TokenSet {
  if (!a.access_token_enc) throw Object.assign(new Error("profile has no stored token"), { code: "auth_expired" });
  return {
    accessToken: deps.decrypt(a.access_token_enc),
    refreshToken: a.refresh_token_enc ? deps.decrypt(a.refresh_token_enc) : null,
    expiresAt: a.token_expires_at ? new Date(a.token_expires_at) : null,
    refreshExpiresAt: a.refresh_expires_at ? new Date(a.refresh_expires_at) : null,
  };
}

export async function saveTokens(deps: WorkerDeps, accountId: string, t: TokenSet) {
  await deps.rpc("worker_save_tokens", {
    p_account: accountId,
    p_access_token_enc: deps.encrypt(t.accessToken),
    p_refresh_token_enc: t.refreshToken ? deps.encrypt(t.refreshToken) : null,
    p_token_expires_at: t.expiresAt?.toISOString() ?? null,
    p_refresh_expires_at: t.refreshExpiresAt?.toISOString() ?? null,
  });
}

/** Renews the token when it runs out within `marginMs`; returns the tokens to use. */
export async function freshTokens(
  deps: WorkerDeps,
  connector: Connector,
  account: AccountPayload,
  marginMs = 10 * 60_000,
): Promise<TokenSet> {
  const tokens = tokensOf(account, deps);
  const now = (deps.now?.() ?? new Date()).getTime();
  if (!tokens.expiresAt || tokens.expiresAt.getTime() - now > marginMs) return tokens;
  const renewed = await connector.refresh(accountRef(account), tokens);
  if (!renewed) return tokens;
  await saveTokens(deps, account.id, renewed);
  return renewed;
}

/** Renews every token that runs out within three days; a refused renewal flags the profile. */
export async function runTokenRefresh(deps: WorkerDeps, opts: { within?: string; limit?: number } = {}) {
  const accounts = await deps.rpc<AccountPayload>("worker_accounts_to_refresh", {
    p_within: opts.within ?? "3 days",
    p_limit: opts.limit ?? 50,
  });
  let renewed = 0;
  let failed = 0;
  for (const a of accounts) {
    try {
      const connector = deps.connectorFor(a.network, a.connector);
      const t = await connector.refresh(accountRef(a), tokensOf(a, deps));
      if (t) {
        await saveTokens(deps, a.id, t);
        renewed++;
      }
    } catch (e) {
      const err = asConnectorError(e);
      failed++;
      deps.log?.("token_refresh_failed", { account: a.id, code: err.code, error: err.message });
      if (err.code === "auth_expired" || (e as { code?: string }).code === "auth_expired") {
        await deps.rpc("worker_set_account_status", { p_account: a.id, p_status: "needs_reauth", p_error: err.message });
      }
    }
  }
  return { checked: accounts.length, renewed, failed };
}
