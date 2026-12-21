import "server-only";
import { timingSafeEqual } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/postgres";
import { one } from "@/lib/db/types";
import { env } from "@/lib/env";
import { audit } from "@/lib/control/audit";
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

async function cookieClient() {
  const e = env();
  const store = await cookies();
  return createServerClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components cannot set cookies; proxy.ts refreshes the session.
        }
      },
    },
  });
}

interface SessionUser {
  userId: string | null;
  email: string | null;
  aal: unknown;
}

async function sessionFromCookies(): Promise<SessionUser> {
  const client = await cookieClient();
  const { data } = await client.auth.getUser();
  const userId = data.user?.id ?? null;
  let aal: unknown = null;
  if (userId) {
    const { data: level } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    aal = level?.currentLevel ?? null;
  }
  return { userId, email: data.user?.email ?? null, aal };
}

/**
 * While control.admin_users is empty, an email listed in ADMIN_BOOTSTRAP_EMAILS
 * becomes the first owner. After that, admins are added by an owner.
 */
async function bootstrapOwner(userId: string, email: string | null): Promise<AdminRole | null> {
  const allowed = env().ADMIN_BOOTSTRAP_EMAILS;
  if (!email || !allowed.includes(email.toLowerCase())) return null;
  return getDb().transaction(async (tx) => {
    await tx.query("lock table control.admin_users in exclusive mode");
    const any = await one(tx, "select 1 from control.admin_users limit 1");
    if (any) return null;
    await tx.query("insert into control.admin_users (user_id, role) values ($1::uuid, 'owner')", [userId]);
    await audit(tx, { kind: "admin", id: userId, role: "owner" }, {
      action: "admin.bootstrap",
      targetType: "admin_user",
      targetId: userId,
      diff: { email, role: "owner" },
    });
    return "owner" as const;
  });
}

async function resolveAdmin(session: SessionUser, minRole: AdminRole): Promise<AdminActor> {
  const e = env();
  const { userId, email, aal } = session;
  if (!userId) throw new HttpError(401, "unauthenticated", "Přihlas se.");
  if (e.ADMIN_REQUIRE_MFA && aal !== "aal2") {
    throw new HttpError(403, "mfa_required", "Admin vyžaduje dvoufázové ověření.");
  }
  const admin = await one<{ role: AdminRole }>(
    getDb(),
    "select role from control.admin_users where user_id = $1::uuid",
    [userId],
  );
  const role = admin?.role ?? (await bootstrapOwner(userId, email));
  if (!role) throw new HttpError(403, "forbidden", "Tento účet nemá přístup do adminu.");
  if (RANK[role] < RANK[minRole]) {
    throw new HttpError(403, "forbidden", `Akce vyžaduje roli ${minRole}.`);
  }
  return { kind: "admin", id: userId, role, email };
}

/**
 * Signs in an admin from the Supabase session (cookie) or an
 * "Authorization: Bearer <access token>" header, checks MFA (aal2) and the
 * role in control.admin_users.
 */
export async function requireAdmin(req: Request, minRole: AdminRole = "viewer"): Promise<AdminActor> {
  const e = env();
  const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!bearer) return resolveAdmin(await sessionFromCookies(), minRole);
  const client = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await client.auth.getUser(bearer);
  return resolveAdmin(
    { userId: data.user?.id ?? null, email: data.user?.email ?? null, aal: decodeJwtPayload(bearer).aal },
    minRole,
  );
}

export type AdminSession =
  | { state: "signed_out" }
  | { state: "mfa_required"; email: string | null }
  | { state: "forbidden"; email: string | null; userId: string }
  | { state: "ok"; admin: AdminActor };

/** For Server Components and Server Functions: who is signed in, without throwing. */
export async function currentAdmin(minRole: AdminRole = "viewer"): Promise<AdminSession> {
  const session = await sessionFromCookies();
  try {
    return { state: "ok", admin: await resolveAdmin(session, minRole) };
  } catch (error) {
    if (!(error instanceof HttpError)) throw error;
    if (error.code === "unauthenticated") return { state: "signed_out" };
    if (error.code === "mfa_required") return { state: "mfa_required", email: session.email };
    return { state: "forbidden", email: session.email, userId: session.userId! };
  }
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(sha256(a));
  const y = Buffer.from(sha256(b));
  return timingSafeEqual(x, y);
}

/** Cron endpoints: "Authorization: Bearer <CRON_SECRET>". */
export function requireCron(req: Request): void {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1] ?? "";
  const secret = env().CRON_SECRET;
  if (!secret) throw new HttpError(503, "not_configured", "CRON_SECRET není nastavený.");
  if (!token || !safeEqual(token, secret)) throw new HttpError(401, "unauthenticated", "Neplatný token.");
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
  const sharedToken = env().CONTROL_SHARED_APP_TOKEN;
  if (sharedToken && safeEqual(token, sharedToken)) {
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
