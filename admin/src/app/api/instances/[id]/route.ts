import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { healthColor } from "@/lib/control/alerts";
import { audit } from "@/lib/control/audit";
import { enqueueJob, getDeployment, getInstance, listJobs } from "@/lib/control/instances";
import type { Alert, Instance } from "@/lib/control/types";
import { getDb } from "@/lib/db/postgres";
import { json, one } from "@/lib/db/types";
import { body, HttpError, idParam, notFound, ok, route } from "@/lib/http";

export const GET = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin(req, "viewer");
  const id = await idParam(params);
  const db = getDb();
  const instance = await getInstance(db, id);
  if (!instance) throw notFound("Instance");
  const [deployment, jobs, alerts, connections, metrics, checks, tickets] = await Promise.all([
    getDeployment(db, id),
    listJobs(db, id, 10),
    db.query<Alert>(
      `select id::text as id, rule_id::text as rule_id, severity, status, summary, value, opened_at, acknowledged_at
         from control.alerts where instance_id = $1::uuid and status <> 'resolved' order by opened_at desc`,
      [id],
    ),
    db.query(
      `select network, profile_id, profile_name, token_expires_at, last_publish_ok_at, last_publish_error_at,
              last_analytics_sync_at, last_error, updated_at
         from control.connection_health where instance_id = $1::uuid order by network, profile_name`,
      [id],
    ),
    db.query(
      `select day, metric, value from control.instance_metrics
        where instance_id = $1::uuid and day >= current_date - 13 order by day, metric`,
      [id],
    ),
    db.query(
      `select checked_at, ok, latency_ms, app_version, error from control.health_checks
        where instance_id = $1::uuid order by checked_at desc limit 10`,
      [id],
    ),
    one<{ open: number; total: number }>(
      db,
      `select count(*) filter (where status not in ('resolved','closed'))::int as open, count(*)::int as total
         from control.tickets where instance_id = $1::uuid`,
      [id],
    ),
  ]);
  return ok({
    instance,
    deployment,
    health: instance.status === "active" ? healthColor(alerts, checks.length > 0 || metrics.length > 0) : "unknown",
    jobs,
    alerts,
    connections,
    metrics,
    health_checks: checks,
    tickets,
  });
});

const patchSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    plan: z.string().trim().min(1).max(50),
    limits: z.record(z.string(), z.number().int().nonnegative()),
    feature_flags: z.record(z.string(), z.boolean()),
    owner_email: z.email(),
    time_zone: z.string().min(1).max(64),
    country_code: z.string().length(2).toUpperCase(),
    locale: z.string().min(2).max(10),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nic ke změně.");

/** Settings the app's workspace mirrors; changing them queues a "sync" job. */
const SYNCED = ["name", "time_zone", "country_code"] as const;

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "owner");
  const id = await idParam(params);
  const patch = await body(req, patchSchema);
  if (patch.time_zone && !Intl.supportedValuesOf("timeZone").includes(patch.time_zone) && patch.time_zone !== "UTC") {
    throw new HttpError(422, "invalid_input", `Neznámé časové pásmo ${patch.time_zone}.`);
  }
  const result = await getDb().transaction(async (tx) => {
    const before = await getInstance(tx, id);
    if (!before) throw notFound("Instance");
    if (before.status === "deleted") throw new HttpError(409, "conflict", "Instance je smazaná.");
    const cols = Object.keys(patch) as (keyof typeof patch)[];
    const sets = cols.map((c, i) => `${c} = $${i + 2}${c === "limits" || c === "feature_flags" ? "::jsonb" : ""}`);
    await tx.query(
      `update control.instances set ${sets.join(", ")} where id = $1::uuid`,
      [id, ...cols.map((c) => (c === "limits" || c === "feature_flags" ? json(patch[c]) : patch[c]))],
    );
    const after = (await getInstance(tx, id)) as Instance;
    const needsSync =
      after.workspace_id && after.status !== "provisioning" && SYNCED.some((k) => patch[k] !== undefined && patch[k] !== before[k]);
    const job = needsSync ? await enqueueJob(tx, { instanceId: id, type: "sync", createdBy: admin.id }) : null;
    await audit(tx, admin, { action: "instance.update", targetType: "instance", targetId: id, diff: patch });
    return { instance: after, job };
  });
  return ok(result);
});
