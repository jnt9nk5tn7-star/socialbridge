import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db/postgres";
import { env } from "@/lib/env";
import { supabaseAuthAdmin } from "./adapters/auth-admin";
import { httpHealthProbe } from "./adapters/health-probe";
import { fsMigrations } from "./adapters/migrations-fs";
import { notifier } from "./adapters/notifier";
import { supabaseManagement } from "./adapters/supabase-management";
import { vaultSecrets } from "./adapters/vault-secrets";
import type { JobDeps } from "./jobs/steps";
import type { MonitorDeps } from "./monitoring";
import { PermanentError, type SqlExecutor, type TenantTarget } from "./ports";
import { secretPrefix } from "./jobs/steps";
import type { Deployment } from "./types";

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomSecret = () => randomBytes(32).toString("base64url");

function buildDeps(): JobDeps & MonitorDeps {
  const e = env();
  const db = getDb();
  const secrets = vaultSecrets(db);
  const management =
    e.SUPABASE_MANAGEMENT_TOKEN && e.SUPABASE_ORG_SLUG
      ? supabaseManagement({ token: e.SUPABASE_MANAGEMENT_TOKEN, organizationSlug: e.SUPABASE_ORG_SLUG })
      : null;

  const sharedTarget: TenantTarget = {
    sql: db satisfies SqlExecutor,
    auth: supabaseAuthAdmin(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY),
    appUrl: e.SHARED_APP_URL,
  };

  async function dedicatedTarget(deployment: Deployment): Promise<TenantTarget> {
    const ref = deployment.supabase_project_ref;
    if (!management || !ref || !deployment.supabase_url) {
      throw new PermanentError("Dedikovaná instance nemá Supabase projekt nebo chybí přístup k Management API.");
    }
    const serviceRole = await secrets.get(`${secretPrefix(deployment.instance_id)}service_role_key`);
    if (!serviceRole) throw new PermanentError("Ve Vaultu chybí service role klíč dedikované instance.");
    return {
      sql: { query: (text, params) => management.runQuery(ref, text, params) },
      auth: supabaseAuthAdmin(deployment.supabase_url, serviceRole),
      appUrl: deployment.domain ? `https://${deployment.domain}` : e.SHARED_APP_URL,
    };
  }

  return {
    db,
    management,
    secrets,
    migrations: fsMigrations(),
    notifier: notifier(e.SLACK_WEBHOOK_URL),
    health: httpHealthProbe(),
    sharedTarget,
    dedicatedTarget,
    randomSecret,
    hash: sha256,
    sharedHealthUrl: new URL("/api/health", e.SHARED_APP_URL).toString(),
    targetVersion: e.TARGET_APP_VERSION ?? null,
    now: () => new Date(),
  };
}

let deps: ReturnType<typeof buildDeps> | null = null;

export function controlDeps() {
  deps ??= buildDeps();
  return deps;
}
