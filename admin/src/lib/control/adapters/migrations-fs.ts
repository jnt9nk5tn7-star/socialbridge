import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { MigrationSource } from "../ports";

/**
 * Reads the app's migrations from supabase/migrations next to the admin app.
 * The files are added to the deployment by outputFileTracingIncludes in
 * next.config.ts, so tracing ignores this path.
 */
export function fsMigrations(
  dir = path.join(/*turbopackIgnore: true*/ process.cwd(), "..", "supabase", "migrations"),
): MigrationSource {
  return {
    async list() {
      const files = (await readdir(dir)).filter((f) => /^\d{14}_.+\.sql$/.test(f)).sort();
      return Promise.all(
        files.map(async (f) => ({ name: f.replace(/\.sql$/, ""), sql: await readFile(path.join(dir, f), "utf8") })),
      );
    },
  };
}
