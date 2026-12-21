import { z } from "zod";

const isoOrNull = z.iso.datetime({ offset: true }).nullable().optional().transform((v) => v ?? null);

/**
 * Snapshot of one workspace, returned by public.control_workspace_snapshot(uuid)
 * in the instance's database. See docs/instance-contract.md.
 */
export const snapshotSchema = z.object({
  usage: z
    .object({
      users: z.number().nonnegative().default(0),
      active_users_7d: z.number().nonnegative().default(0),
      connected_profiles: z.number().nonnegative().default(0),
      posts_scheduled: z.number().nonnegative().default(0),
      storage_bytes: z.number().nonnegative().default(0),
    })
    .default({ users: 0, active_users_7d: 0, connected_profiles: 0, posts_scheduled: 0, storage_bytes: 0 }),
  publishing: z
    .object({
      overdue: z.number().nonnegative().default(0),
      attempts_24h: z.number().nonnegative().default(0),
      failures_24h: z.number().nonnegative().default(0),
    })
    .default({ overdue: 0, attempts_24h: 0, failures_24h: 0 }),
  connections: z
    .array(
      z.object({
        network: z.string().min(1),
        profile_id: z.string().min(1),
        profile_name: z.string().nullable().optional().transform((v) => v ?? null),
        token_expires_at: isoOrNull,
        last_publish_ok_at: isoOrNull,
        last_publish_error_at: isoOrNull,
        last_analytics_sync_at: isoOrNull,
        last_error: z.string().nullable().optional().transform((v) => v ?? null),
      }),
    )
    .default([]),
});

export type WorkspaceSnapshot = z.infer<typeof snapshotSchema>;

const DAY = 24 * 60 * 60 * 1000;

export interface MetricInputs {
  snapshot: WorkspaceSnapshot | null;
  limits: Record<string, number>;
  consecutiveHealthFailures: number;
  appVersion: string | null;
  targetVersion: string | null;
  now: Date;
}

/**
 * Turns a snapshot into the flat metrics that alert rules compare against.
 * Metrics that cannot be computed (no snapshot yet) are left out, so their
 * rules neither open nor resolve alerts.
 */
export function computeMetrics(input: MetricInputs): Record<string, number> {
  const metrics: Record<string, number> = {
    health_consecutive_failures: input.consecutiveHealthFailures,
  };

  if (input.targetVersion && input.appVersion) {
    metrics.version_lag = input.appVersion === input.targetVersion ? 0 : 1;
  }

  const s = input.snapshot;
  if (!s) return metrics;

  const now = input.now.getTime();
  metrics.users = s.usage.users;
  metrics.active_users_7d = s.usage.active_users_7d;
  metrics.connected_profiles = s.usage.connected_profiles;
  metrics.posts_scheduled = s.usage.posts_scheduled;
  metrics.storage_bytes = s.usage.storage_bytes;
  metrics.publish_overdue = s.publishing.overdue;
  metrics.publish_attempts_24h = s.publishing.attempts_24h;
  metrics.publish_failures_24h = s.publishing.failures_24h;
  metrics.publish_error_rate_24h =
    s.publishing.attempts_24h > 0 ? s.publishing.failures_24h / s.publishing.attempts_24h : 0;

  let expired = 0;
  let expiring = 0;
  let stale = 0;
  for (const c of s.connections) {
    if (c.token_expires_at) {
      const t = Date.parse(c.token_expires_at);
      if (t <= now) expired++;
      else if (t - now <= 7 * DAY) expiring++;
    }
    if (!c.last_analytics_sync_at || now - Date.parse(c.last_analytics_sync_at) > 2 * DAY) stale++;
  }
  metrics.tokens_expired = expired;
  metrics.tokens_expiring_7d = expiring;
  metrics.analytics_stale_48h = stale;

  const ratios: number[] = [];
  if (input.limits.users) ratios.push(s.usage.users / input.limits.users);
  if (input.limits.profiles) ratios.push(s.usage.connected_profiles / input.limits.profiles);
  metrics.limit_usage_ratio = ratios.length ? Math.max(...ratios) : 0;

  return metrics;
}
