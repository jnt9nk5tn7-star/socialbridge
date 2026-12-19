import "server-only";
import { timingSafeEqual } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/postgres";
import { one } from "@/lib/db/types";
import { env } from "@/lib/env";
import { sha256 } from "@/lib/control/deps";
import type { Actor, AdminRole, Instance } from "@/lib/control/types";
import { HttpError } from "./http";

const RANK: Record<AdminRole, number> = { viewer: 0, support: 1, owner: 2 };

export type AdminActor = Extract<Actor, { kind: "admin" }> & { email: string | null };

function decodeJwtPayload(token: string): Record<string, unknown> {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"));
  } catch {
    return {};
  }
}

/**
 * Signs in an admin from the Supabase session (cookie) or an
 * "Authorization: Bearer <access token>" header, checks MFA (aal2) and the
 * role in control.admin_users.
 */
export async function requireAdmin(req: Request, minRole: AdminRole = "viewer"): Promise<AdminActor> {
  const e = env();
  const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  let userId: string | null = null;
  let email: string | null = null;
  let aal: unknown = null;

  if (bearer) {
    const client = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await client.auth.getUser(bearer);
    userId = data.user?.id ?? null;
    email = data.user?.email ?? null;
    aal = decodeJwtPayload(bearer).aal;
  } else {
    const store = await cookies();
    const client = createServerClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          for (const { name, value, options } of list) store.set(name, value, options);
        },
      },
    });
    const { data } = await client.auth.getUser();
    userId = data.user?.id ?? null;
    email = data.user?.email ?? null;
    if (userId) {
      const { data: level } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      aal = level?.currentLevel ?? null;
    }
  }

  if (!userId) throw new HttpError(401, "unauthenticated", "Přihlaste se.");
  if (e.ADMIN_REQUIRE_MFA && aal !== "aal2") {
    throw new HttpError(403, "mfa_required", "Admin vyžaduje dvoufázové ověření.");
  }
  const admin = await one<{ role: AdminRole }>(
    getDb(),
    "select role from control.admin_users where user_id = $1::uuid",
    [userId],
  );
  if (!admin) throw new HttpError(403, "forbidden", "Tento účet nemá přístup do adminu.");
  if (RANK[admin.role] < RANK[minRole]) {
    throw new HttpError(403, "forbidden", `Akce vyžaduje roli ${minRole}.`);
  }
  return { kind: "admin", id: userId, role: admin.role, email };
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(sha256(a));
  const y = Buffer.from(sha256(b));
  return timingSafeEqual(x, y);
}

/** Cron endpoints: "Authorization: Bearer <CRON_SECRET>". */
export function requireCron(req: Request): void {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1] ?? "";
  if (!token || !safeEqual(token, env().CRON_SECRET)) throw new HttpError(401, "unauthenticated", "Neplatný token.");
}

/**
 * Intake API used by the Social Bridge app. The shared app sends the shared
 * token and names its workspace (or the instance); a dedicated deployment
 * sends its own token.
 */
export async function requireInstance(
  req: Request,
  ids: { instance_id?: string | null; workspace_id?: string | null },
): Promise<Instance> {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1] ?? "";
  if (!token) throw new HttpError(401, "unauthenticated", "Chybí token.");
  const db = getDb();
  const columns = `id::text as id, slug, name, deployment_mode, status, plan, limits, feature_flags, owner_email, locale,
    time_zone, country_code, workspace_id::text as workspace_id, created_by::text as created_by, created_at, updated_at`;
  let instance: Instance | null;
  if (safeEqual(token, env().CONTROL_SHARED_APP_TOKEN)) {
    if (!ids.instance_id && !ids.workspace_id) {
      throw new HttpError(422, "invalid_input", "Chybí workspace_id nebo instance_id.");
    }
    instance = await one<Instance>(
      db,
      `select ${columns} from control.instances
        where deployment_mode = 'shared'
          and ($1::uuid is null or id = $1::uuid)
          and ($2::uuid is null or workspace_id = $2::uuid)`,
      [ids.instance_id ?? null, ids.workspace_id ?? null],
    );
  } else {
    instance = await one<Instance>(db, `select ${columns} from control.instances where intake_token_hash = $1`, [
      sha256(token),
    ]);
    if (instance && ids.instance_id && instance.id !== ids.instance_id) instance = null;
  }
  if (!instance) throw new HttpError(401, "unauthenticated", "Neplatný token nebo instance.");
  if (instance.status === "deleted") throw new HttpError(410, "gone", "Instance byla smazána.");
  return instance;
}
