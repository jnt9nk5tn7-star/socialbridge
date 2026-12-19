import { asConnectorError, ConnectorError } from "@/lib/connectors/errors";
import type { PublishOutcome, PublishRequest } from "@/lib/connectors/types";
import type { WorkerDeps } from "./deps";
import { accountRef, freshTokens } from "./tokens";
import type { ClaimedPublication } from "./types";

export type PublishRunResult = {
  /** manual publications that became due and now wait for a person */
  manual: number;
  claimed: number;
  published: number;
  deferred: number;
  retrying: number;
  failed: number;
};

/**
 * One pass of scheduled publishing: claims due publications, publishes new ones and follows up on
 * those still processing at the network. Safe to run from several workers at once (rows are locked
 * with SKIP LOCKED) and on a schedule (every minute from Vercel Cron or the `npm run worker` loop).
 */
export async function runPublishing(deps: WorkerDeps, opts: { limit?: number } = {}): Promise<PublishRunResult> {
  const [manual] = await deps.rpc<number>("worker_due_manual_publications", {});
  const claimed = await deps.rpc<ClaimedPublication>("worker_claim_publications", {
    p_worker: deps.workerId,
    p_limit: opts.limit ?? 10,
    p_stale: "15 minutes",
  });
  const result: PublishRunResult = { manual: manual ?? 0, claimed: claimed.length, published: 0, deferred: 0, retrying: 0, failed: 0 };
  for (const item of claimed) {
    const outcome = await publishOne(deps, item);
    result[outcome]++;
  }
  return result;
}

async function publishOne(deps: WorkerDeps, item: ClaimedPublication): Promise<keyof Omit<PublishRunResult, "claimed" | "manual">> {
  const pub = item.publication;
  const isCheck = pub.status !== "publishing";
  const attemptId = isCheck
    ? null
    : (await deps.rpc<number>("worker_begin_attempt", { p_publication: pub.id, p_worker: deps.workerId }))[0];

  try {
    const connector = deps.connectorFor(item.account.network, item.account.connector);
    const tokens = await freshTokens(deps, connector, item.account);
    const request: PublishRequest = {
      account: accountRef(item.account),
      tokens,
      format: item.variant.format,
      caption: item.variant.caption,
      firstComment: item.variant.first_comment,
      linkUrl: item.variant.link_url,
      settings: item.variant.settings ?? {},
      media: await Promise.all(
        item.media.map(async (m) => ({
          kind: m.kind,
          url: await deps.mediaUrl(m.storage_path),
          mimeType: m.mime_type,
          altText: m.alt_text,
          width: m.width,
          height: m.height,
          durationMs: m.duration_ms,
        })),
      ),
      idempotencyKey: pub.id,
    };

    let outcome: PublishOutcome;
    if (isCheck) {
      if (!pub.external_id) throw new ConnectorError("permanent", "nothing to check: the network returned no id");
      outcome = await connector.checkPublish(request, pub.external_id);
    } else {
      outcome = await connector.publish(request);
    }

    if (outcome.status === "published") {
      await deps.rpc("worker_complete_publication", {
        p_publication: pub.id,
        p_external_id: outcome.externalId,
        p_permalink: outcome.permalink ?? null,
        p_published_at: (outcome.publishedAt ?? deps.now?.() ?? new Date()).toISOString(),
      });
    } else {
      await deps.rpc("worker_defer_publication", {
        p_publication: pub.id,
        p_status: outcome.status,
        p_external_id: outcome.externalId,
        p_check_after_seconds: outcome.checkAfterSeconds,
      });
    }
    if (attemptId != null) {
      await deps.rpc("worker_end_attempt", { p_attempt: attemptId, p_ok: true, p_error: null, p_response: outcome });
    }
    deps.log?.("publication", { id: pub.id, network: item.account.network, status: outcome.status });
    return outcome.status === "published" ? "published" : "deferred";
  } catch (e) {
    const err = asConnectorError(e);
    const needsReauth = err.code === "auth_expired" || (e as { code?: string }).code === "auth_expired";
    const [status] = await deps.rpc<string>("worker_fail_publication", {
      p_publication: pub.id,
      p_error: `${err.code}: ${err.message}`,
      p_retryable: err.retryable,
      p_needs_reauth: needsReauth,
      p_max_attempts: 5,
    });
    if (attemptId != null) {
      await deps.rpc("worker_end_attempt", {
        p_attempt: attemptId,
        p_ok: false,
        p_error: `${err.code}: ${err.message}`,
        p_response: err.details ?? null,
      });
    }
    deps.log?.("publication_failed", { id: pub.id, network: item.account.network, code: err.code, error: err.message, next: status });
    return status === "failed" ? "failed" : "retrying";
  }
}
