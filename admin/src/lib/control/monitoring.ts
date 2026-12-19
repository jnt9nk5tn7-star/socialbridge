import type { Db } from "@/lib/db/types";
import { planAlerts, healthColor, type HealthColor } from "./alerts";
import { getDeployment } from "./instances";
import { computeMetrics, snapshotSchema, type WorkspaceSnapshot } from "./metrics";
import type { HealthProbe, Notifier, TenantTarget } from "./ports";
import { workspaceSnapshot } from "./tenant";
import type { Alert, AlertRule, Deployment, Instance } from "./types";

export interface MonitorDeps {
  db: Db;
  health: HealthProbe;
  notifier: Notifier;
  sharedTarget: TenantTarget;
  dedicatedTarget(deployment: Deployment): Promise<TenantTarget>;
  /** Health URL of the shared app, checked once per run for all shared instances. */
  sharedHealthUrl: string;
  targetVersion: string | null;
  now(): Date;
}

export interface CollectResult {
  instanceId: string;
  slug: string;
  color: HealthColor;
  opened: string[];
  resolved: string[];
  snapshot: "ok" | "missing" | "error";
  error?: string;
}

type HealthResult = Awaited<ReturnType<HealthProbe["check"]>>;

async function consecutiveFailures(db: Db, instanceId: string): Promise<number> {
  const rows = await db.query<{ ok: boolean }>(
    "select ok from control.health_checks where instance_id = $1::uuid order by checked_at desc limit 20",
    [instanceId],
  );
  let n = 0;
  for (const r of rows) {
    if (r.ok) break;
    n++;
  }
  return n;
}

export async function collectInstance(
  deps: MonitorDeps,
  instance: Instance,
  rules: readonly AlertRule[],
  healthCache: Map<string, Promise<HealthResult>>,
): Promise<CollectResult> {
  const { db } = deps;
  const now = deps.now();
  const deployment = instance.deployment_mode === "dedicated" ? await getDeployment(db, instance.id) : null;

  // 1. availability
  const url =
    instance.deployment_mode === "shared"
      ? deps.sharedHealthUrl
      : (deployment?.health_url ?? (deployment?.domain ? `https://${deployment.domain}/api/health` : null));
  let appVersion: string | null = null;
  if (url) {
    if (!healthCache.has(url)) healthCache.set(url, deps.health.check(url));
    const h = await healthCache.get(url)!;
    appVersion = h.version;
    await db.query(
      `insert into control.health_checks (instance_id, checked_at, ok, latency_ms, app_version, error)
       values ($1::uuid, $2, $3, $4, $5, $6)`,
      [instance.id, now.toISOString(), h.ok, h.latencyMs, h.version, h.error],
    );
    if (deployment && h.ok && h.version && h.version !== deployment.app_version) {
      await db.query("update control.deployments set app_version = $2 where instance_id = $1::uuid", [
        instance.id,
        h.version,
      ]);
    }
  }

  // 2. workspace snapshot from the instance's database
  let snapshot: WorkspaceSnapshot | null = null;
  let snapshotState: CollectResult["snapshot"] = "missing";
  let error: string | undefined;
  if (instance.workspace_id) {
    try {
      const target =
        instance.deployment_mode === "shared" ? deps.sharedTarget : deployment ? await deps.dedicatedTarget(deployment) : null;
      const raw = target ? await workspaceSnapshot(target.sql, instance.workspace_id) : null;
      if (raw !== null) {
        snapshot = snapshotSchema.parse(raw);
        snapshotState = "ok";
      }
    } catch (e) {
      snapshotState = "error";
      error = e instanceof Error ? e.message : String(e);
    }
  }

  // 3. metrics
  const metrics = computeMetrics({
    snapshot,
    limits: instance.limits,
    consecutiveHealthFailures: url ? await consecutiveFailures(db, instance.id) : 0,
    appVersion: instance.deployment_mode === "dedicated" ? appVersion : null,
    targetVersion: deps.targetVersion,
    now,
  });
  const day = now.toISOString().slice(0, 10);
  for (const [metric, value] of Object.entries(metrics)) {
    await db.query(
      `insert into control.instance_metrics (instance_id, day, metric, value, updated_at)
       values ($1::uuid, $2::date, $3, $4, now())
       on conflict (instance_id, day, metric) do update set value = excluded.value, updated_at = now()`,
      [instance.id, day, metric, value],
    );
  }
  for (const c of snapshot?.connections ?? []) {
    await db.query(
      `insert into control.connection_health
         (instance_id, network, profile_id, profile_name, token_expires_at, last_publish_ok_at,
          last_publish_error_at, last_analytics_sync_at, last_error, updated_at)
       values ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, now())
       on conflict (instance_id, network, profile_id) do update set
         profile_name = excluded.profile_name, token_expires_at = excluded.token_expires_at,
         last_publish_ok_at = excluded.last_publish_ok_at, last_publish_error_at = excluded.last_publish_error_at,
         last_analytics_sync_at = excluded.last_analytics_sync_at, last_error = excluded.last_error, updated_at = now()`,
      [
        instance.id,
        c.network,
        c.profile_id,
        c.profile_name,
        c.token_expires_at,
        c.last_publish_ok_at,
        c.last_publish_error_at,
        c.last_analytics_sync_at,
        c.last_error,
      ],
    );
  }

  // 4. alerts
  const unresolved = await db.query<Alert>(
    `select id::text as id, instance_id::text as instance_id, rule_id::text as rule_id, severity, status, summary, value,
            opened_at, acknowledged_by::text as acknowledged_by, acknowledged_at, resolved_at
       from control.alerts where instance_id = $1::uuid and status <> 'resolved'`,
    [instance.id],
  );
  const plan = planAlerts(rules, metrics, unresolved);
  const opened: string[] = [];
  for (const { rule, value } of plan.open) {
    const inserted = await db.query<{ id: string }>(
      `insert into control.alerts (instance_id, rule_id, severity, summary, value)
       values ($1::uuid, $2::uuid, $3::control.alert_severity, $4, $5)
       on conflict do nothing returning id::text as id`,
      [instance.id, rule.id, rule.severity, rule.description, value],
    );
    if (inserted.length) {
      opened.push(rule.key);
      if (rule.severity !== "info") {
        await deps.notifier
          .notify(`[${rule.severity}] ${instance.name} (${instance.slug}): ${rule.description} (hodnota ${value})`)
          .catch(() => undefined);
      }
    }
  }
  for (const { alert, value } of plan.update) {
    await db.query("update control.alerts set value = $2 where id = $1::uuid", [alert.id, value]);
  }
  for (const alert of plan.resolve) {
    await db.query("update control.alerts set status = 'resolved', resolved_at = now() where id = $1::uuid", [alert.id]);
  }
  const resolvedIds = new Set(plan.resolve.map((a) => a.id));
  const stillOpen = [
    ...unresolved.filter((a) => !resolvedIds.has(a.id)),
    ...plan.open.map((o) => ({ severity: o.rule.severity })),
  ];
  const ruleKey = new Map(rules.map((r) => [r.id, r.key]));

  return {
    instanceId: instance.id,
    slug: instance.slug,
    color: healthColor(stillOpen, Boolean(url) || snapshotState === "ok"),
    opened,
    resolved: plan.resolve.map((a) => ruleKey.get(a.rule_id) ?? a.rule_id),
    snapshot: snapshotState,
    ...(error ? { error } : {}),
  };
}

export async function loadRules(db: Db): Promise<AlertRule[]> {
  return db.query<AlertRule>(
    `select id::text as id, key, metric, comparator, threshold, severity, enabled, description
       from control.alert_rules order by key`,
  );
}

/** One monitoring pass over every active instance. */
export async function collectAll(deps: MonitorDeps, concurrency = 4): Promise<CollectResult[]> {
  const instances = await deps.db.query<Instance>(
    `select id::text as id, slug, name, deployment_mode, status, plan, limits, feature_flags, owner_email, locale,
            time_zone, country_code, workspace_id::text as workspace_id, created_by::text as created_by, created_at, updated_at
       from control.instances where status = 'active' order by created_at`,
  );
  const rules = await loadRules(deps.db);
  const cache = new Map<string, Promise<HealthResult>>();
  const results: CollectResult[] = [];
  let next = 0;
  async function worker() {
    while (next < instances.length) {
      const instance = instances[next++];
      try {
        results.push(await collectInstance(deps, instance, rules, cache));
      } catch (e) {
        results.push({
          instanceId: instance.id,
          slug: instance.slug,
          color: "unknown",
          opened: [],
          resolved: [],
          snapshot: "error",
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, instances.length) }, worker));
  return results;
}

