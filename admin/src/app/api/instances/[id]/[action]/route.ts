import { after } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/control/audit";
import { controlDeps } from "@/lib/control/deps";
import { enqueueJob, getInstance, JOB_COLUMNS } from "@/lib/control/instances";
import { runDueJobs } from "@/lib/control/jobs/runner";
import type { InstanceStatus, Job, JobType } from "@/lib/control/types";
import { getDb } from "@/lib/db/postgres";
import { one } from "@/lib/db/types";
import { body, HttpError, idParam, notFound, ok, route } from "@/lib/http";

const ACTIONS = ["suspend", "resume", "archive", "delete", "upgrade", "retry"] as const;
type Action = (typeof ACTIONS)[number];

/** From which instance statuses an action may start. */
const ALLOWED_FROM: Record<Exclude<Action, "retry">, InstanceStatus[]> = {
  suspend: ["active"],
  resume: ["suspended", "archived"],
  archive: ["active", "suspended"],
  delete: ["archived", "failed"],
  upgrade: ["active"],
};

const actionBody = z.object({
  reason: z.string().trim().min(3).max(500),
  confirm_slug: z.string().optional(),
  target_version: z.string().trim().min(1).max(50).optional(),
});

export const POST = route<{ id: string; action: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "owner");
  const { action } = await params;
  if (!(ACTIONS as readonly string[]).includes(action)) throw notFound("Akce");
  const id = await idParam(params);
  const input = await body(req, actionBody);

  const job = await getDb().transaction(async (tx) => {
    const instance = await getInstance(tx, id);
    if (!instance) throw notFound("Instance");

    if (action === "retry") {
      const failed = await one<Job>(
        tx,
        `update control.provisioning_jobs
            set status = 'queued', attempts = 0, run_after = now(), finished_at = null, last_error = null
          where id = (select id from control.provisioning_jobs where instance_id = $1::uuid
                       order by created_at desc limit 1)
            and status = 'failed'
          returning ${JOB_COLUMNS}`,
        [id],
      );
      if (!failed) throw new HttpError(409, "conflict", "Poslední úloha instance neselhala, není co opakovat.");
      if (instance.status === "failed") {
        await tx.query("update control.instances set status = 'provisioning' where id = $1::uuid", [id]);
      }
      await audit(tx, admin, { action: "job.retry", targetType: "job", targetId: failed.id, reason: input.reason });
      return failed;
    }

    const a = action as Exclude<Action, "retry">;
    if (!ALLOWED_FROM[a].includes(instance.status)) {
      throw new HttpError(409, "conflict", `Akci ${a} nejde spustit ve stavu ${instance.status}.`);
    }
    if (a === "delete" && input.confirm_slug !== instance.slug) {
      throw new HttpError(422, "confirmation_required", "Pro smazání vyplňte confirm_slug se slugem instance.");
    }
    if (a === "upgrade" && instance.deployment_mode !== "dedicated") {
      throw new HttpError(409, "conflict", "Sdílené instance se aktualizují s hlavní aplikací.");
    }
    if (a !== "delete" && !instance.workspace_id && instance.status !== "failed") {
      throw new HttpError(409, "conflict", "Instance zatím nemá pracovní prostor v aplikaci.");
    }
    const created = await enqueueJob(tx, {
      instanceId: id,
      type: a as JobType,
      params: { reason: input.reason, ...(input.target_version ? { target_version: input.target_version } : {}) },
      createdBy: admin.id,
    });
    await audit(tx, admin, { action: `instance.${a}`, targetType: "instance", targetId: id, reason: input.reason });
    return created;
  });

  after(() => runDueJobs(controlDeps(), { limit: 3, budgetMs: 25_000 }).then(() => undefined));
  return ok({ job }, 202);
});
