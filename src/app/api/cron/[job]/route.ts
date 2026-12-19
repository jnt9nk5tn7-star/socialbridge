import { timingSafeEqual } from "node:crypto";
import { runMetricsImport, runPublishing, runTokenRefresh } from "@/lib/worker";
import { serverWorkerDeps } from "@/lib/worker/server";
import { jsonError } from "../../_lib";

export const maxDuration = 300;

const JOBS = {
  /** every minute */
  publish: (deps: ReturnType<typeof serverWorkerDeps>) => runPublishing(deps, { limit: 25 }),
  /** hourly; each profile at most every 6 hours */
  metrics: (deps: ReturnType<typeof serverWorkerDeps>) => runMetricsImport(deps),
  /** daily */
  tokens: (deps: ReturnType<typeof serverWorkerDeps>) => runTokenRefresh(deps),
} as const;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  return Boolean(secret) && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

/**
 * GET /api/cron/publish | metrics | tokens with "Authorization: Bearer $CRON_SECRET" (Vercel Cron sends
 * it by itself). The same jobs run in a loop with `npm run worker` on hosting without cron.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/cron/[job]">) {
  if (!authorized(request)) return jsonError(401, "unauthorized");
  const { job } = await ctx.params;
  if (!(job in JOBS)) return jsonError(404, "unknown job");
  const deps = serverWorkerDeps(`cron:${job}`);
  const result = await JOBS[job as keyof typeof JOBS](deps);
  return Response.json({ job, ...result });
}
