import { describe, expect, it } from "vitest";
import { collectAll } from "@/lib/control/monitoring";
import { fakeHealth, testDeps } from "./fakes";
import { controlDb } from "./pglite";

const SNAPSHOT_FN = (body: string) => `
  create or replace function public.control_workspace_snapshot(ws uuid) returns jsonb language sql as $$ select '${body}'::jsonb $$;
`;

async function setup() {
  const { db, pg } = await controlDb();
  const [ws] = await db.query<{ id: string }>(
    "insert into public.workspaces (name, slug) values ('Sever', 'sever') returning id::text as id",
  );
  const [i] = await db.query<{ id: string }>(
    `insert into control.instances (slug, name, plan, owner_email, status, workspace_id, limits)
     values ('sever', 'Sever', 'pro', 's@example.com', 'active', $1::uuid, '{"users": 5, "profiles": 4}')
     returning id::text as id`,
    [ws.id],
  );
  return { db, pg, instanceId: i.id };
}

describe("monitoring", () => {
  it("records health and stays quiet while the app has no snapshot function", async () => {
    const { db } = await setup();
    const deps = testDeps({ db });
    const [r] = await collectAll(deps);
    expect(r).toMatchObject({ snapshot: "missing", color: "green", opened: [] });
    const checks = await db.query("select * from control.health_checks");
    expect(checks).toHaveLength(1);
  });

  it("opens alerts from the snapshot, notifies, and resolves them when fixed", async () => {
    const { db, pg, instanceId } = await setup();
    const soon = new Date(Date.now() + 2 * 864e5).toISOString();
    const past = new Date(Date.now() - 864e5).toISOString();
    await pg.exec(
      SNAPSHOT_FN(
        JSON.stringify({
          usage: { users: 5, active_users_7d: 3, connected_profiles: 2 },
          publishing: { overdue: 2, attempts_24h: 10, failures_24h: 1 },
          connections: [
            { network: "instagram", profile_id: "ig1", profile_name: "@sever", token_expires_at: soon, last_analytics_sync_at: past },
            { network: "linkedin", profile_id: "li1", token_expires_at: past },
          ],
        }),
      ),
    );
    const deps = testDeps({ db });
    const [r] = await collectAll(deps);
    expect(r.snapshot).toBe("ok");
    expect(r.color).toBe("red");
    expect(r.opened.sort()).toEqual(["analytics-stale", "limit-usage", "publish-overdue", "tokens-expired", "tokens-expiring"]);
    // info alerts are not pushed
    expect(deps.notices).toHaveLength(4);

    const metrics = await db.query<{ metric: string; value: number }>(
      "select metric, value from control.instance_metrics where instance_id = $1::uuid",
      [instanceId],
    );
    const m = Object.fromEntries(metrics.map((x) => [x.metric, x.value]));
    expect(m).toMatchObject({ publish_error_rate_24h: 0.1, tokens_expired: 1, tokens_expiring_7d: 1, limit_usage_ratio: 1 });
    expect(await db.query("select * from control.connection_health")).toHaveLength(2);

    // a second pass with the same state opens nothing new
    const [again] = await collectAll(deps);
    expect(again.opened).toEqual([]);

    await pg.exec(SNAPSHOT_FN(JSON.stringify({ usage: { users: 1, active_users_7d: 1 }, connections: [] })));
    const [fixed] = await collectAll(deps);
    expect(fixed.resolved.sort()).toEqual(["analytics-stale", "limit-usage", "publish-overdue", "tokens-expired", "tokens-expiring"]);
    expect(fixed.color).toBe("green");
  });

  it("raises a critical alert after two failed health checks in a row", async () => {
    const { db } = await setup();
    const health = fakeHealth({ ok: false });
    const deps = testDeps({ db, health });
    const [first] = await collectAll(deps);
    expect(first.opened).toEqual([]);
    const [second] = await collectAll(deps);
    expect(second.opened).toEqual(["health-failing"]);
    expect(second.color).toBe("red");
    health.answer = { ok: true, version: "1.0.0" };
    const [third] = await collectAll(deps);
    expect(third.resolved).toEqual(["health-failing"]);
  });

  it("checks the shared app once per pass for all shared instances", async () => {
    const { db } = await setup();
    await db.query(
      "insert into control.instances (slug, name, plan, owner_email, status) values ('b', 'B', 'pro', 'b@example.com', 'active')",
    );
    const health = fakeHealth();
    await collectAll(testDeps({ db, health }));
    expect(health.calls).toEqual(["https://app.example.com/api/health"]);
    expect(await db.query("select * from control.health_checks")).toHaveLength(2);
  });
});
