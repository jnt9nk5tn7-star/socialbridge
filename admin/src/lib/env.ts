import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v.trim() : undefined));

const schema = z.object({
  // Direct Postgres connection. On Vercel with the Supabase integration the
  // pooler URL arrives as POSTGRES_URL, which is used when DATABASE_URL is empty.
  DATABASE_URL: optional,
  POSTGRES_URL: optional,
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  ADMIN_REQUIRE_MFA: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v !== "false"),
  // Emails that become the first owner on sign-in while control.admin_users is empty.
  ADMIN_BOOTSTRAP_EMAILS: optional.transform((v) =>
    (v ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ),
  // Without these the cron and intake endpoints answer 503; the admin UI still works.
  CRON_SECRET: optional.pipe(z.string().min(16).optional()),
  CONTROL_SHARED_APP_TOKEN: optional.pipe(z.string().min(16).optional()),
  SHARED_APP_URL: z.url(),
  SUPABASE_MANAGEMENT_TOKEN: optional,
  SUPABASE_ORG_SLUG: optional,
  TARGET_APP_VERSION: optional,
  SLACK_WEBHOOK_URL: optional,
});

export type Env = z.infer<typeof schema> & { databaseUrl: string };

let cached: Env | null = null;

/**
 * postgres.js sends unknown URL parameters to the server as settings, so keep
 * only the ones it understands (the Vercel integration adds e.g. "supa=...").
 */
export function cleanDatabaseUrl(raw: string): string {
  const url = new URL(raw);
  for (const key of [...url.searchParams.keys()]) {
    if (key !== "sslmode") url.searchParams.delete(key);
  }
  return url.toString();
}

/** Validated server environment. Throws on the first use if something is missing. */
export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    const databaseUrl = parsed.success ? (parsed.data.DATABASE_URL ?? parsed.data.POSTGRES_URL) : undefined;
    if (!parsed.success || !databaseUrl) {
      const fields = parsed.success ? ["DATABASE_URL"] : parsed.error.issues.map((i) => i.path.join("."));
      throw new Error(`Invalid admin environment: ${fields.join(", ")}`);
    }
    cached = { ...parsed.data, databaseUrl: cleanDatabaseUrl(databaseUrl) };
  }
  return cached;
}
