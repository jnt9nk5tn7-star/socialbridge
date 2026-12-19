import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v.trim() : undefined));

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  ADMIN_REQUIRE_MFA: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v !== "false"),
  CRON_SECRET: z.string().min(16),
  CONTROL_SHARED_APP_TOKEN: z.string().min(16),
  SHARED_APP_URL: z.url(),
  SUPABASE_MANAGEMENT_TOKEN: optional,
  SUPABASE_ORG_SLUG: optional,
  TARGET_APP_VERSION: optional,
  SLACK_WEBHOOK_URL: optional,
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

/** Validated server environment. Throws on the first use if something is missing. */
export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Invalid admin environment: ${fields}`);
    }
    cached = parsed.data;
  }
  return cached;
}
