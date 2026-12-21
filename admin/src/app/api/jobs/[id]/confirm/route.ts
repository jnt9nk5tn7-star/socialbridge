import { after } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/control/audit";
import { controlDeps } from "@/lib/control/deps";
import { getJob, JOB_COLUMNS } from "@/lib/control/instances";
import { runDueJobs } from "@/lib/control/jobs/runner";
import type { Job } from "@/lib/control/types";
import { getDb } from "@/lib/db/postgres";
import { json, one } from "@/lib/db/types";
import { body, HttpError, idParam, notFound, ok, route } from "@/lib/http";

/** Steps that wait for a person to do something outside the admin. */
const MANUAL_STEPS = ["oauth_redirects", "hosting_removed"] as const;

const schema = z.object({ step: z.enum(MANUAL_STEPS), note: z.string().max(500).optional() });

export const POST = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "owner");
  const id = await idParam(params);
  const input = await body(req, schema);
  const job = await getDb().transaction(async (tx) => {
    const current = await getJob(tx, id);
    if (!current) throw notFound("Úloha");
    if (!["waiting", "queued"].includes(current.status)) {
      throw new HttpError(409, "conflict", "Potvrzovat jde jen u čekající úlohy.");
    }
    const updated = await one<Job>(
      tx,
      `update control.provisioning_jobs
          set confirmations = confirmations || jsonb_build_object($2::text, $3::jsonb), run_after = now()
        where id = $1::uuid returning ${JOB_COLUMNS}`,
      [id, input.step, json({ by: admin.id, at: new Date().toISOString(), note: input.note ?? null })],
    );
    await audit(tx, admin, { action: "job.confirm", targetType: "job", targetId: id, diff: { step: input.step } });
    return updated;
  });
  after(() => runDueJobs(controlDeps(), { limit: 3, budgetMs: 25_000 }).then(() => undefined));
  return ok({ job });
});
