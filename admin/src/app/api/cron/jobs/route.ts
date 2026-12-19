import { requireCron } from "@/lib/auth";
import { controlDeps } from "@/lib/control/deps";
import { runDueJobs } from "@/lib/control/jobs/runner";
import { ok, route } from "@/lib/http";

export const maxDuration = 60;

/** Runs due provisioning jobs. Call every minute from a scheduler (GET or POST). */
const handler = route(async (req) => {
  requireCron(req);
  const reports = await runDueJobs(controlDeps(), { limit: 10, budgetMs: 45_000 });
  return ok({ ran: reports.length, reports });
});

export const GET = handler;
export const POST = handler;
