/**
 * Long-running worker for hosting without cron: publishes due posts every 30 s, imports metrics every
 * 15 min (each profile at most every 6 h) and renews tokens every 6 h.
 *   npm run worker            loop
 *   npm run worker -- --once  one pass of every job, then exit
 * Needs the same env as the app (.env.local): Supabase URL and secret key, TOKEN_ENCRYPTION_KEY, connector keys.
 */
import { runMetricsImport, runPublishing, runTokenRefresh } from "../src/lib/worker";
import { serverWorkerDeps } from "../src/lib/worker/server";

const once = process.argv.includes("--once");
const deps = serverWorkerDeps();
let stopping = false;

async function every(name: string, ms: number, job: () => Promise<unknown>) {
  while (!stopping) {
    try {
      const result = await job();
      deps.log?.(`${name}_done`, result as Record<string, unknown>);
    } catch (e) {
      deps.log?.(`${name}_crashed`, { error: e instanceof Error ? e.message : String(e) });
    }
    if (once) return;
    await new Promise((r) => setTimeout(r, ms));
  }
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    stopping = true;
    deps.log?.("stopping", { signal });
  });
}

await Promise.all([
  every("publish", 30_000, () => runPublishing(deps, { limit: 25 })),
  every("metrics", 15 * 60_000, () => runMetricsImport(deps)),
  every("tokens", 6 * 60 * 60_000, () => runTokenRefresh(deps)),
]);
