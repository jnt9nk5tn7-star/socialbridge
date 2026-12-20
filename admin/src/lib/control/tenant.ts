import { PermanentError, type SqlExecutor } from "./ports";

/**
 * Operations on public.workspaces in an instance's database. The schema is
 * owned by the Social Bridge app (supabase/migrations/*_workspaces.sql);
 * see docs/instance-contract.md for what the admin relies on.
 */

export async function findUserIdByEmail(sql: SqlExecutor, email: string): Promise<string | null> {
  const rows = await sql.query<{ id: string }>(
    "select id::text as id from auth.users where lower(email) = lower($1) limit 1",
    [email],
  );
  return rows[0]?.id ?? null;
}

export async function ensureWorkspace(
  sql: SqlExecutor,
  input: { slug: string; name: string; timeZone: string; countryCode: string; ownerId: string },
): Promise<string> {
  await sql.query(
    `insert into public.workspaces (name, slug, time_zone, country_code, created_by)
     values ($1, $2, $3, $4, $5::uuid)
     on conflict (slug) do nothing`,
    [input.name, input.slug, input.timeZone, input.countryCode, input.ownerId],
  );
  const rows = await sql.query<{ id: string; created_by: string | null }>(
    "select id::text as id, created_by::text as created_by from public.workspaces where slug = $1",
    [input.slug],
  );
  const ws = rows[0];
  if (!ws) throw new Error(`Workspace ${input.slug} was not created`);
  if (ws.created_by !== input.ownerId) {
    throw new PermanentError(`Slug „${input.slug}“ už v aplikaci používá jiný pracovní prostor.`);
  }
  return ws.id;
}

export async function isOwner(sql: SqlExecutor, workspaceId: string, userId: string): Promise<boolean> {
  const rows = await sql.query<{ ok: boolean }>(
    `select exists (
       select 1 from public.workspace_members
        where workspace_id = $1::uuid and user_id = $2::uuid and role = 'owner'
     ) as ok`,
    [workspaceId, userId],
  );
  return rows[0]?.ok === true;
}

async function hasColumn(sql: SqlExecutor, table: string, column: string): Promise<boolean> {
  const rows = await sql.query<{ ok: boolean }>(
    `select exists (
       select 1 from information_schema.columns
        where table_schema = 'public' and table_name = $1 and column_name = $2
     ) as ok`,
    [table, column],
  );
  return rows[0]?.ok === true;
}

export async function setWorkspaceSuspended(sql: SqlExecutor, workspaceId: string, suspended: boolean): Promise<void> {
  if (!(await hasColumn(sql, "workspaces", "suspended_at"))) {
    throw new PermanentError(
      "Aplikace zatím nemá sloupec public.workspaces.suspended_at, pozastavení nejde provést (docs/instance-contract.md).",
    );
  }
  await sql.query(
    `update public.workspaces
        set suspended_at = case when $2::boolean then coalesce(suspended_at, now()) else null end
      where id = $1::uuid`,
    [workspaceId, suspended],
  );
}

export async function updateWorkspaceSettings(
  sql: SqlExecutor,
  workspaceId: string,
  input: { name: string; timeZone: string; countryCode: string },
): Promise<void> {
  await sql.query(
    "update public.workspaces set name = $2, time_zone = $3, country_code = $4 where id = $1::uuid",
    [workspaceId, input.name, input.timeZone, input.countryCode],
  );
}

export async function deleteWorkspace(sql: SqlExecutor, workspaceId: string): Promise<void> {
  await sql.query("delete from public.workspaces where id = $1::uuid", [workspaceId]);
}

/** Returns null while the app does not provide public.control_workspace_snapshot yet. */
export async function workspaceSnapshot(sql: SqlExecutor, workspaceId: string): Promise<unknown | null> {
  const fn = await sql.query<{ ok: boolean }>(
    "select to_regprocedure('public.control_workspace_snapshot(uuid)') is not null as ok",
  );
  if (!fn[0]?.ok) return null;
  const rows = await sql.query<{ s: unknown }>("select public.control_workspace_snapshot($1::uuid) as s", [
    workspaceId,
  ]);
  const value = rows[0]?.s ?? null;
  return typeof value === "string" ? JSON.parse(value) : value;
}
