import { describe, expect, it } from "vitest";
import { controlDb } from "./pglite";

describe("control plane migration", () => {
  it("applies on top of the app schema and seeds alert rules", async () => {
    const { db } = await controlDb();
    const rules = await db.query<{ key: string }>("select key from control.alert_rules order by key");
    expect(rules.map((r) => r.key)).toContain("health-failing");
    expect(rules.length).toBe(9);
  });

  it("keeps the audit log append-only", async () => {
    const { db } = await controlDb();
    await db.query("insert into control.audit_log (actor_kind, action, target_type) values ('system', 'x', 'y')");
    await expect(db.query("update control.audit_log set action = 'z'")).rejects.toThrow(/append-only/);
    await expect(db.query("delete from control.audit_log")).rejects.toThrow(/append-only/);
  });

  it("allows only one unfinished job per instance", async () => {
    const { db } = await controlDb();
    const [i] = await db.query<{ id: string }>(
      "insert into control.instances (slug, name, plan, owner_email) values ('a', 'A', 'pro', 'a@example.com') returning id",
    );
    await db.query("insert into control.provisioning_jobs (instance_id, type) values ($1, 'create')", [i.id]);
    await expect(
      db.query("insert into control.provisioning_jobs (instance_id, type) values ($1, 'sync')", [i.id]),
    ).rejects.toThrow(/provisioning_jobs_one_active_idx/);
  });

  it("claims a due job once and takes back an expired lease", async () => {
    const { db } = await controlDb();
    const [i] = await db.query<{ id: string }>(
      "insert into control.instances (slug, name, plan, owner_email) values ('b', 'B', 'pro', 'b@example.com') returning id",
    );
    await db.query("insert into control.provisioning_jobs (instance_id, type) values ($1, 'create')", [i.id]);
    const first = await db.query<{ attempts: number }>("select * from control.claim_jobs(5, 300)");
    expect(first).toHaveLength(1);
    expect(first[0].attempts).toBe(1);
    expect(await db.query("select * from control.claim_jobs(5, 300)")).toHaveLength(0);
    await db.query("update control.provisioning_jobs set locked_until = now() - interval '1 second'");
    expect(await db.query("select * from control.claim_jobs(5, 300)")).toHaveLength(1);
  });

  it("rejects slugs the app would not accept", async () => {
    const { db } = await controlDb();
    await expect(
      db.query("insert into control.instances (slug, name, plan, owner_email) values ('Bad Slug', 'x', 'p', 'e')"),
    ).rejects.toThrow(/check/);
  });
});
