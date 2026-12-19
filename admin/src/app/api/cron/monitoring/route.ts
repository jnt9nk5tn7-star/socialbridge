import { requireCron } from "@/lib/auth";
import { controlDeps } from "@/lib/control/deps";
import { collectAll } from "@/lib/control/monitoring";
import { ok, route } from "@/lib/http";

export const maxDuration = 60;

/** One monitoring pass over active instances. Call every 5 minutes (GET or POST). */
const handler = route(async (req) => {
  requireCron(req);
  const results = await collectAll(controlDeps());
  return ok({ instances: results.length, results });
});

export const GET = handler;
export const POST = handler;
