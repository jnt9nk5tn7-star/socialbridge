import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { Rpc } from "@/lib/worker/rpc";

const MIGRATIONS_DIR = path.join(import.meta.dirname, "../../supabase/migrations");

/**
 * Stand-ins for what Supabase provides: API roles, auth.users with the columns the migrations touch,
 * and auth.uid()/auth.role() reading the same settings PostgREST sets for a request.
 */
const SUPABASE_STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text unique,
    raw_user_meta_data jsonb not null default '{}',
    last_sign_in_at timestamptz
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create function auth.role() returns text language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'service_role')
  $$;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
`;

/** App migrations only: the admin's control schema and storage need Supabase-only extensions. */
function appMigrations(): string[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql") && !f.includes("control_plane") && !f.includes("storage"))
    .sort()
    .map((f) => readFileSync(path.join(MIGRATIONS_DIR, f), "utf8"));
}

export async function appDb() {
  const pg = new PGlite();
  await pg.exec(SUPABASE_STUBS);
  for (const sql of appMigrations()) await pg.exec(sql);
  return pg;
}

export type Pg = PGlite;

/** Runs fn as a signed-in user, with RLS on, like a request through PostgREST. */
export async function asUser<T>(pg: Pg, userId: string, fn: (tx: Pick<Pg, "query">) => Promise<T>): Promise<T> {
  return pg.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.role', 'authenticated', true)`, [userId]);
    await tx.query("set local role authenticated");
    return fn(tx);
  });
}

/** The worker's RPC over PGlite, as the service role (same SQL functions as supabase.rpc). */
export function pgRpc(pg: Pg): Rpc {
  return async (fn, args) => {
    const names = Object.keys(args);
    const sql = `select * from public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) as result`;
    const res = await pg.query<Record<string, unknown>>(sql, names.map((n) => toParam(args[n])));
    return res.rows.map((r) => ("result" in r && Object.keys(r).length === 1 ? r.result : r)) as never;
  };
}

function toParam(v: unknown) {
  if (v !== null && typeof v === "object" && !(v instanceof Date) && !Array.isArray(v)) return JSON.stringify(v);
  return v;
}

export async function seedUser(pg: Pg, email: string): Promise<string> {
  const { rows } = await pg.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [email]);
  return rows[0].id;
}

/** A workspace with an owner, an editor and an approver, plus one connected (mock) profile per network. */
export async function seedWorkspace(pg: Pg, slug = "sever") {
  const owner = await seedUser(pg, `owner@${slug}.test`);
  const editor = await seedUser(pg, `editor@${slug}.test`);
  const approver = await seedUser(pg, `approver@${slug}.test`);
  const { rows } = await pg.query<{ id: string }>(
    "insert into public.workspaces (name, slug, created_by) values ($1, $2, $3) returning id",
    [slug, slug, owner],
  );
  const workspaceId = rows[0].id;
  await pg.query(
    "insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'editor'), ($1, $3, 'approver')",
    [workspaceId, editor, approver],
  );
  const accounts: Record<string, string> = {};
  const kinds = { instagram: "instagram_business", facebook: "facebook_page", linkedin: "linkedin_organization", tiktok: "tiktok_account" };
  for (const [network, kind] of Object.entries(kinds)) {
    const r = await pg.query<{ id: string }>(
      `select public.connect_social_account($1, $2, $3, $4, $5, $6, null, true, 'mock', '{}', $7, 'enc:mock-access', 'enc:mock-refresh', now() + interval '60 days', null) as id`,
      [workspaceId, network, kind, `${network}-${slug}`, `Sever ${network}`, `@sever.${network}`, owner],
    );
    accounts[network] = r.rows[0].id;
  }
  return { workspaceId, owner, editor, approver, accounts };
}
