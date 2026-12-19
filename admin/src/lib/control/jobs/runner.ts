import { json } from "@/lib/db/types";
import { audit } from "../audit";
import { getDeployment, getInstance, JOB_COLUMNS, setInstanceStatus } from "../instances";
import { PermanentError } from "../ports";
import type { Job } from "../types";
import { backoffSeconds, runSteps, type JobResult } from "./engine";
import { planJob, type JobDeps } from "./steps";

const LEASE_SECONDS = 300;

export interface RunReport {
  jobId: string;
  instanceId: string;
  type: Job["type"];
  result: JobResult;
}

async function finish(deps: JobDeps, job: Job, result: JobResult): Promise<void> {
  await deps.db.transaction(async (tx) => {
    if (result.kind === "succeeded") {
      await tx.query(
        `update control.provisioning_jobs
            set status = 'succeeded', finished_at = now(), locked_until = null, last_error = null
          where id = $1::uuid`,
        [job.id],
      );
    } else if (result.kind === "waiting") {
      // waiting is not a failed attempt
      await tx.query(
        `update control.provisioning_jobs
            set status = 'waiting', attempts = greatest(attempts - 1, 0), locked_until = null,
                run_after = now() + make_interval(secs => $2), last_error = $3
          where id = $1::uuid`,
        [job.id, result.retryInSeconds, result.message],
      );
    } else {
      const giveUp = result.permanent || job.attempts >= job.max_attempts;
      await tx.query(
        `update control.provisioning_jobs
            set status = $2::control.job_status, locked_until = null, last_error = $3,
                run_after = now() + make_interval(secs => $4),
                finished_at = case when $2 = 'failed' then now() else null end
          where id = $1::uuid`,
        [job.id, giveUp ? "failed" : "queued", `${result.step}: ${result.error}`, backoffSeconds(job.attempts)],
      );
      if (giveUp && job.type === "create") await setInstanceStatus(tx, job.instance_id, "failed");
    }
    if (result.kind !== "waiting") {
      await audit(tx, { kind: "system", id: null }, {
        action: `job.${result.kind}`,
        targetType: "job",
        targetId: job.id,
        diff: { type: job.type, instance_id: job.instance_id, ...(result.kind === "failed" ? { error: result.error } : {}) },
      });
    }
  });
}

/** Runs one claimed job to its next stop (done, waiting or failed). */
export async function runJob(deps: JobDeps, job: Job): Promise<JobResult> {
  const instance = await getInstance(deps.db, job.instance_id);
  if (!instance) {
    const result: JobResult = { kind: "failed", step: "load", error: "Instance neexistuje", permanent: true };
    await finish(deps, job, result);
    return result;
  }
  let result: JobResult;
  try {
    const steps = planJob(deps, job, instance);
    result = await runSteps(
      steps,
      { job, instance, deployment: await getDeployment(deps.db, instance.id) },
      async (state) => {
        await deps.db.query("update control.provisioning_jobs set steps = $2::jsonb where id = $1::uuid", [
          job.id,
          json(state),
        ]);
      },
      () => new Date(),
      async () => ({
        instance: (await getInstance(deps.db, instance.id)) ?? instance,
        deployment: await getDeployment(deps.db, instance.id),
      }),
    );
  } catch (error) {
    result = {
      kind: "failed",
      step: "plan",
      error: error instanceof Error ? error.message : String(error),
      permanent: error instanceof PermanentError,
    };
  }
  await finish(deps, job, result);
  return result;
}

/**
 * Claims due jobs and runs them one by one until the time budget is spent.
 * Safe to call from several workers at once: claiming uses SKIP LOCKED.
 */
export async function runDueJobs(deps: JobDeps, opts: { limit?: number; budgetMs?: number } = {}): Promise<RunReport[]> {
  const started = Date.now();
  const budget = opts.budgetMs ?? 45_000;
  const reports: RunReport[] = [];
  while (reports.length < (opts.limit ?? 10) && Date.now() - started < budget) {
    const [job] = await deps.db.query<Job>(
      `select ${JOB_COLUMNS} from control.claim_jobs(1, $1)`,
      [LEASE_SECONDS],
    );
    if (!job) break;
    reports.push({ jobId: job.id, instanceId: job.instance_id, type: job.type, result: await runJob(deps, job) });
  }
  return reports;
}
