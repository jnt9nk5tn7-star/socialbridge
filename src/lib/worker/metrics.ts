import { asConnectorError } from "@/lib/connectors/errors";
import type { WorkerDeps } from "./deps";
import { accountRef, freshTokens } from "./tokens";
import type { MetricsDueAccount } from "./types";

/**
 * Imports analytics for profiles not synced in the last `every` (default 6 hours): the latest numbers
 * of each post published in the last 30 days, and the profile's followers for today.
 */
export async function runMetricsImport(deps: WorkerDeps, opts: { every?: string; days?: number; limit?: number } = {}) {
  const accounts = await deps.rpc<MetricsDueAccount>("worker_accounts_due_for_metrics", {
    p_every: opts.every ?? "6 hours",
    p_days: opts.days ?? 30,
    p_limit: opts.limit ?? 20,
  });
  let posts = 0;
  let failed = 0;
  for (const a of accounts) {
    try {
      const connector = deps.connectorFor(a.network, a.connector);
      const tokens = await freshTokens(deps, connector, a);
      const result = await connector.fetchMetrics({
        account: accountRef(a),
        tokens,
        posts: a.publications.map((p) => ({ publicationId: p.id, externalId: p.external_id, publishedAt: new Date(p.published_at) })),
      });
      const [stored] = await deps.rpc<number>("worker_store_metrics", {
        p_account: a.id,
        p_payload: {
          posts: result.posts.map(({ publicationId, ...m }) => ({ publication_id: publicationId, ...m })),
          account: result.account ?? null,
        },
      });
      posts += stored ?? 0;
    } catch (e) {
      const err = asConnectorError(e);
      failed++;
      deps.log?.("metrics_failed", { account: a.id, code: err.code, error: err.message });
      if (err.code === "auth_expired") {
        await deps.rpc("worker_set_account_status", { p_account: a.id, p_status: "needs_reauth", p_error: err.message });
      }
    }
  }
  return { accounts: accounts.length, posts, failed };
}
