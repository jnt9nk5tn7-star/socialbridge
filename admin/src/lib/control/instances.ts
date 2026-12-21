import { json, one, type Db } from "@/lib/db/types";
import { audit } from "./audit";
import type { Actor, Deployment, DeploymentMode, Instance, InstanceStatus, Job, JobType } from "./types";

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

const instanceColumns = (p = "") =>
  `${p}id::text as id, ${p}slug, ${p}name, ${p}deployment_mode, ${p}status, ${p}plan, ${p}limits, ${p}feature_flags,
   ${p}owner_email, ${p}locale, ${p}time_zone, ${p}country_code, ${p}workspace_id::text as workspace_id,
   ${p}created_by::text as created_by, ${p}created_at, ${p}updated_at`;
const INSTANCE_COLUMNS = instanceColumns();

export const JOB_COLUMNS = `id::text as id, instance_id::text as instance_id, type, status, params, steps, confirmations,
  attempts, max_attempts, run_after, last_error, created_by::text as created_by, created_at, started_at, finished_at`;

export interface NewInstance {
  slug: string;
  name: string;
  deploymentMode: DeploymentMode;
  plan: string;
  limits: Record<string, number>;
  featureFlags: Record<string, boolean>;
  ownerEmail: string;
  locale: string;
  timeZone: string;
  countryCode: string;
  region?: string;
}

export async function getInstance(db: Db, id: string): Promise<Instance | null> {
  return one<Instance>(db, `select ${INSTANCE_COLUMNS} from control.instances where id = $1::uuid`, [id]);
}

export async function listInstances(
  db: Db,
  filter: { status?: InstanceStatus; mode?: DeploymentMode; q?: string },
): Promise<
  (Instance & { open_alerts: number; worst_severity: string | null; open_tickets: number; has_data: boolean })[]
> {
  return db.query(
    `select ${instanceColumns("i.")},
            (select count(*)::int from control.alerts a where a.instance_id = i.id and a.status <> 'resolved') as open_alerts,
            (select a.severity::text from control.alerts a where a.instance_id = i.id and a.status <> 'resolved'
              order by array_position(array['critical','warning','info']::text[], a.severity::text) limit 1) as worst_severity,
            (select count(*)::int from control.tickets t where t.instance_id = i.id and t.status not in ('resolved','closed')) as open_tickets,
            (exists (select 1 from control.health_checks h where h.instance_id = i.id)
              or exists (select 1 from control.instance_metrics m where m.instance_id = i.id)) as has_data
       from control.instances i
      where ($1::control.instance_status is null or i.status = $1::control.instance_status)
        and ($2::control.deployment_mode is null or i.deployment_mode = $2::control.deployment_mode)
        and ($3::text is null or i.name ilike '%' || $3 || '%' or i.slug ilike '%' || $3 || '%')
        and i.status <> 'deleted'
      order by i.created_at desc`,
    [filter.status ?? null, filter.mode ?? null, filter.q ?? null],
  );
}

export async function getDeployment(db: Db, instanceId: string): Promise<Deployment | null> {
  return one<Deployment>(
    db,
    `select instance_id::text as instance_id, region, supabase_project_ref, supabase_url, hosting_project_id, domain,
            health_url, app_version, schema_version, secrets_ref, last_deploy_at
       from control.deployments where instance_id = $1::uuid`,
    [instanceId],
  );
}

export async function updateDeployment(db: Db, instanceId: string, patch: Partial<Omit<Deployment, "instance_id">>) {
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (keys.length === 0) return;
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  await db.query(`update control.deployments set ${sets} where instance_id = $1::uuid`, [
    instanceId,
    ...keys.map((k) => patch[k] ?? null),
  ]);
}

export async function setInstanceStatus(db: Db, id: string, status: InstanceStatus): Promise<void> {
  await db.query("update control.instances set status = $2::control.instance_status where id = $1::uuid", [id, status]);
}

export async function setWorkspaceId(db: Db, id: string, workspaceId: string): Promise<void> {
  await db.query("update control.instances set workspace_id = $2::uuid where id = $1::uuid", [id, workspaceId]);
}

export async function enqueueJob(
  db: Db,
  input: { instanceId: string; type: JobType; params?: Record<string, unknown>; createdBy: string | null },
): Promise<Job> {
  const running = await one<{ id: string }>(
    db,
    "select id::text as id from control.provisioning_jobs where instance_id = $1::uuid and status in ('queued','running','waiting')",
    [input.instanceId],
  );
  if (running) throw new ConflictError("Instance už má rozpracovanou úlohu, počkejte na její dokončení.");
  const job = await one<Job>(
    db,
    `insert into control.provisioning_jobs (instance_id, type, params, created_by)
     values ($1::uuid, $2::control.job_type, $3::jsonb, $4::uuid)
     returning ${JOB_COLUMNS}`,
    [input.instanceId, input.type, json(input.params ?? {}), input.createdBy],
  );
  return job!;
}

/** Creates the instance record and its "create" job in one transaction. */
export async function createInstance(db: Db, actor: Actor, input: NewInstance): Promise<{ instance: Instance; job: Job }> {
  return db.transaction(async (tx) => {
    const taken = await one(tx, "select 1 from control.instances where slug = $1", [input.slug]);
    if (taken) throw new ConflictError(`Slug „${input.slug}“ už existuje.`);
    const instance = (await one<Instance>(
      tx,
      `insert into control.instances
         (slug, name, deployment_mode, plan, limits, feature_flags, owner_email, locale, time_zone, country_code, created_by)
       values ($1, $2, $3::control.deployment_mode, $4, $5::jsonb, $6::jsonb, $7, $8, $9, $10, $11::uuid)
       returning ${INSTANCE_COLUMNS}`,
      [
        input.slug,
        input.name,
        input.deploymentMode,
        input.plan,
        json(input.limits),
        json(input.featureFlags),
        input.ownerEmail,
        input.locale,
        input.timeZone,
        input.countryCode,
        actor.kind === "admin" ? actor.id : null,
      ],
    ))!;
    if (input.deploymentMode === "dedicated") {
      await tx.query("insert into control.deployments (instance_id, region) values ($1::uuid, $2)", [
        instance.id,
        input.region,
      ]);
    }
    const job = await enqueueJob(tx, { instanceId: instance.id, type: "create", createdBy: instance.created_by });
    await audit(tx, actor, { action: "instance.create", targetType: "instance", targetId: instance.id, diff: input });
    return { instance, job };
  });
}

export async function getJob(db: Db, id: string): Promise<Job | null> {
  return one<Job>(db, `select ${JOB_COLUMNS} from control.provisioning_jobs where id = $1::uuid`, [id]);
}

export async function listJobs(db: Db, instanceId: string, limit = 20): Promise<Job[]> {
  return db.query<Job>(
    `select ${JOB_COLUMNS} from control.provisioning_jobs where instance_id = $1::uuid order by created_at desc limit $2`,
    [instanceId, limit],
  );
}

export interface UnmanagedWorkspace {
  id: string;
  name: string;
  slug: string;
  owner_email: string | null;
  members: number;
  created_at: string;
}

/** Workspaces in the shared project that no instance points to (created by users in the app). */
export async function listUnmanagedWorkspaces(db: Db): Promise<UnmanagedWorkspace[]> {
  return db.query<UnmanagedWorkspace>(
    `select w.id::text as id, w.name, w.slug, u.email::text as owner_email,
            (select count(*)::int from public.workspace_members m where m.workspace_id = w.id) as members,
            w.created_at
       from public.workspaces w
       left join auth.users u on u.id = w.created_by
      where not exists (select 1 from control.instances i where i.workspace_id = w.id)
      order by w.created_at desc`,
  );
}

function instanceSlug(base: string, suffix = ""): string {
  const cleaned = base.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "prostor";
  return (cleaned.slice(0, 40 - suffix.length).replace(/-+$/g, "") + suffix).slice(0, 40);
}

/**
 * Registers an existing shared workspace as an active instance, without a
 * provisioning job: the workspace and its owner already exist.
 */
export async function adoptWorkspace(db: Db, actor: Actor, workspaceId: string, plan = "pilot"): Promise<Instance> {
  return db.transaction(async (tx) => {
    const ws = await one<{ id: string; name: string; slug: string; time_zone: string; country_code: string; owner_email: string | null }>(
      tx,
      `select w.id::text as id, w.name, w.slug, w.time_zone, w.country_code, u.email::text as owner_email
         from public.workspaces w left join auth.users u on u.id = w.created_by
        where w.id = $1::uuid
        for update of w`,
      [workspaceId],
    );
    if (!ws) throw new ConflictError("Pracovní prostor neexistuje.");
    const taken = await one(tx, "select 1 from control.instances where workspace_id = $1::uuid", [workspaceId]);
    if (taken) throw new ConflictError("Pracovní prostor už v adminu je.");
    let slug = instanceSlug(ws.slug);
    for (let n = 2; await one(tx, "select 1 from control.instances where slug = $1", [slug]); n++) {
      slug = instanceSlug(ws.slug, `-${n}`);
    }
    const instance = (await one<Instance>(
      tx,
      `insert into control.instances
         (slug, name, deployment_mode, status, plan, owner_email, time_zone, country_code, workspace_id, created_by)
       values ($1, $2, 'shared', 'active', $3, $4, $5, $6, $7::uuid, $8::uuid)
       returning ${INSTANCE_COLUMNS}`,
      [
        slug,
        ws.name.slice(0, 120),
        plan,
        ws.owner_email ?? "",
        ws.time_zone,
        ws.country_code,
        ws.id,
        actor.kind === "admin" ? actor.id : null,
      ],
    ))!;
    await audit(tx, actor, {
      action: "instance.adopt",
      targetType: "instance",
      targetId: instance.id,
      diff: { workspace_id: ws.id, slug, plan },
    });
    return instance;
  });
}
