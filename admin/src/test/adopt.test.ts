import { describe, expect, it } from "vitest";
import { adoptWorkspace, listInstances, listUnmanagedWorkspaces } from "@/lib/control/instances";
import type { Actor } from "@/lib/control/types";
import { cleanDatabaseUrl } from "@/lib/env";
import { controlDb } from "./pglite";

const admin: Actor = { kind: "admin", id: "00000000-0000-0000-0000-000000000001", role: "owner" };
const owner = "00000000-0000-0000-0000-0000000000aa";

async function setup() {
  const { db } = await controlDb();
  await db.query("insert into auth.users (id, email) values ($1, 'admin@example.com'), ($2, 'klara@example.com')", [
    admin.id,
    owner,
  ]);
  await db.query("insert into control.admin_users (user_id, role) values ($1, 'owner')", [admin.id]);
  const [ws] = await db.query<{ id: string }>(
    "insert into public.workspaces (name, slug, created_by) values ('Pivovar Sever', 'pivovar-sever', $1) returning id::text as id",
    [owner],
  );
  return { db, workspaceId: ws.id };
}

describe("adopting app workspaces", () => {
  it("lists workspaces without an instance and turns one into an active shared instance", async () => {
    const { db, workspaceId } = await setup();
    expect(await listUnmanagedWorkspaces(db)).toMatchObject([
      { id: workspaceId, name: "Pivovar Sever", owner_email: "klara@example.com", members: 1 },
    ]);

    const instance = await adoptWorkspace(db, admin, workspaceId);
    expect(instance).toMatchObject({
      slug: "pivovar-sever",
      status: "active",
      deployment_mode: "shared",
      workspace_id: workspaceId,
      owner_email: "klara@example.com",
    });
    expect(await listUnmanagedWorkspaces(db)).toEqual([]);
    expect(await listInstances(db, {})).toMatchObject([{ id: instance.id, has_data: false }]);
    const [log] = await db.query<{ action: string }>("select action from control.audit_log");
    expect(log.action).toBe("instance.adopt");
  });

  it("refuses to adopt the same workspace twice and avoids slug clashes", async () => {
    const { db, workspaceId } = await setup();
    await db.query(
      "insert into control.instances (slug, name, plan, owner_email) values ('pivovar-sever', 'Jiný', 'pro', 'x@example.com')",
    );
    const instance = await adoptWorkspace(db, admin, workspaceId);
    expect(instance.slug).toBe("pivovar-sever-2");
    await expect(adoptWorkspace(db, admin, workspaceId)).rejects.toThrow(/už v adminu/);
  });
});

describe("database url", () => {
  it("keeps sslmode and drops parameters postgres.js would send to the server", () => {
    expect(cleanDatabaseUrl("postgres://u:p@h:6543/postgres?sslmode=require&supa=base-pooler.x")).toBe(
      "postgres://u:p@h:6543/postgres?sslmode=require",
    );
  });
});
