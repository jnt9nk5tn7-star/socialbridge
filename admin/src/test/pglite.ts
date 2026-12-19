import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import type { Db } from "@/lib/db/types";

const MIGRATION = path.join(import.meta.dirname, "../../../supabase/migrations/20261219200000_control_plane.sql");

/** Stand-ins for what Supabase provides: API roles and auth.users. */
const SUPABASE_STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique);
`;

/**
 * The app's workspace tables as phase 1 defines them (public.workspaces,
 * public.workspace_members and the trigger that makes the creator owner).
 */
export const APP_SCHEMA = `
  create type public.workspace_role as enum ('owner', 'admin', 'editor', 'approver');
  create table public.workspaces (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    slug text not null unique,
    country_code char(2) not null default 'CZ',
    time_zone text not null default 'Europe/Prague',
    created_by uuid references auth.users (id),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
  create table public.workspace_members (
    workspace_id uuid not null references public.workspaces (id) on delete cascade,
    user_id uuid not null references auth.users (id),
    role public.workspace_role not null,
    suspended_at timestamptz,
    created_at timestamptz not null default now(),
    primary key (workspace_id, user_id)
  );
  create function public.on_workspace_created() returns trigger language plpgsql as $$
  begin
    if new.created_by is not null then
      insert into public.workspace_members (workspace_id, user_id, role) values (new.id, new.created_by, 'owner');
    end if;
    return new;
  end $$;
  create trigger on_workspace_created after insert on public.workspaces
    for each row execute function public.on_workspace_created();
`;

type Queryable = Pick<PGlite, "query"> | Transaction;

function wrap(pg: Queryable, depth = 0): Db {
  return {
    async query<T>(text: string, params: readonly unknown[] = []) {
      const res = await pg.query<T>(text, params as unknown[]);
      return res.rows;
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      if ("transaction" in pg) return (pg as PGlite).transaction((tx) => fn(wrap(tx, 1)));
      const sp = `sp_${depth}_${Math.random().toString(36).slice(2)}`;
      await pg.query(`savepoint ${sp}`);
      try {
        const result = await fn(wrap(pg, depth + 1));
        await pg.query(`release savepoint ${sp}`);
        return result;
      } catch (e) {
        await pg.query(`rollback to savepoint ${sp}`);
        throw e;
      }
    },
  };
}

/** A fresh in-memory Postgres with the Supabase stubs, the app schema and the control migration. */
export async function controlDb(opts: { appSchema?: boolean } = {}): Promise<{ pg: PGlite; db: Db }> {
  const pg = new PGlite();
  await pg.exec(SUPABASE_STUBS);
  if (opts.appSchema !== false) await pg.exec(APP_SCHEMA);
  await pg.exec(readFileSync(MIGRATION, "utf8"));
  return { pg, db: wrap(pg) };
}

/** A database standing in for a dedicated client project (no control schema). */
export async function tenantDb(): Promise<{ pg: PGlite; db: Db }> {
  const pg = new PGlite();
  await pg.exec(SUPABASE_STUBS);
  await pg.exec(APP_SCHEMA);
  return { pg, db: wrap(pg) };
}
