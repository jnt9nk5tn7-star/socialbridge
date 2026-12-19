import { describe, expect, it } from "vitest";
import { createInstance, getDeployment, getInstance, getJob } from "@/lib/control/instances";
import { runDueJobs } from "@/lib/control/jobs/runner";
import type { Actor } from "@/lib/control/types";
import { fakeHealth, fakeManagement, testDeps } from "./fakes";
import { controlDb, tenantDb } from "./pglite";

const admin: Actor = { kind: "admin", id: "00000000-0000-0000-0000-000000000001", role: "owner" };

async function withAdmin() {
  const ctx = await controlDb();
  await ctx.db.query("insert into auth.users (id, email) values ($1, 'jakub@example.com')", [admin.id]);
  await ctx.db.query("insert into control.admin_users (user_id, role) values ($1, 'owner')", [admin.id]);
  return ctx;
}

const base = {
  plan: "pro",
  limits: { users: 5, profiles: 10 },
  featureFlags: {},
  locale: "cs",
  timeZone: "Europe/Prague",
  countryCode: "CZ",
};

describe("shared instance provisioning", () => {
  it("invites the owner, creates the workspace and activates the instance", async () => {
    const { db } = await withAdmin();
    const deps = testDeps({ db });
    const { instance, job } = await createInstance(db, admin, {
      ...base,
      slug: "sever-outdoor",
      name: "Sever Outdoor",
      deploymentMode: "shared",
      ownerEmail: "marketing@sever.example",
    });

    const reports = await runDueJobs(deps);
    expect(reports).toHaveLength(1);
    expect(reports[0].result).toEqual({ kind: "succeeded" });

    const after = await getInstance(db, instance.id);
    expect(after?.status).toBe("active");
    expect(after?.workspace_id).toBeTruthy();

    const members = await db.query<{ role: string; email: string }>(
      `select m.role::text as role, u.email from public.workspace_members m join auth.users u on u.id = m.user_id
        where m.workspace_id = $1::uuid`,
      [after!.workspace_id],
    );
    expect(members).toEqual([{ role: "owner", email: "marketing@sever.example" }]);

    const finished = await getJob(db, job.id);
    expect(finished?.status).toBe("succeeded");
    // jsonb does not keep key order
    expect(Object.keys(finished!.steps).sort()).toEqual(["activate", "create_workspace", "invite_owner", "notify", "verify"]);
    expect(Object.values(finished!.steps).every((s) => s.status === "done")).toBe(true);
    expect(deps.notices[0]).toContain("Sever Outdoor");

    const audit = await db.query<{ action: string }>("select action from control.audit_log order by id");
    expect(audit.map((a) => a.action)).toEqual(["instance.create", "job.succeeded"]);
  });

  it("reuses an existing user instead of inviting again", async () => {
    const { db } = await withAdmin();
    await db.query("insert into auth.users (email) values ('existing@example.com')");
    const deps = testDeps({ db });
    await createInstance(db, admin, { ...base, slug: "a", name: "A", deploymentMode: "shared", ownerEmail: "Existing@example.com" });
    await runDueJobs(deps);
    expect((deps.sharedTarget.auth as unknown as { invited: string[] }).invited).toEqual([]);
  });

  it("fails for good when the slug belongs to someone else's workspace", async () => {
    const { db } = await withAdmin();
    await db.query("insert into public.workspaces (name, slug) values ('Cizí', 'taken')");
    const deps = testDeps({ db });
    const { instance, job } = await createInstance(db, admin, {
      ...base,
      slug: "taken",
      name: "Taken",
      deploymentMode: "shared",
      ownerEmail: "x@example.com",
    });
    const [report] = await runDueJobs(deps);
    expect(report.result).toMatchObject({ kind: "failed", step: "create_workspace", permanent: true });
    expect((await getJob(db, job.id))?.status).toBe("failed");
    expect((await getInstance(db, instance.id))?.status).toBe("failed");
  });

  it("retries a transient failure later and continues where it stopped", async () => {
    const { db } = await withAdmin();
    const deps = testDeps({ db });
    let failOnce = true;
    const realInvite = deps.sharedTarget.auth.inviteUser;
    deps.sharedTarget.auth.inviteUser = async (email, url) => {
      if (failOnce) {
        failOnce = false;
        throw new Error("SMTP timeout");
      }
      return realInvite(email, url);
    };
    const { job } = await createInstance(db, admin, { ...base, slug: "c", name: "C", deploymentMode: "shared", ownerEmail: "c@example.com" });

    const [first] = await runDueJobs(deps);
    expect(first.result).toMatchObject({ kind: "failed", permanent: false });
    let state = await getJob(db, job.id);
    expect(state?.status).toBe("queued");
    expect(new Date(state!.run_after).getTime()).toBeGreaterThan(Date.now());

    await db.query("update control.provisioning_jobs set run_after = now()");
    const [second] = await runDueJobs(deps);
    expect(second.result).toEqual({ kind: "succeeded" });
    state = await getJob(db, job.id);
    expect(state?.attempts).toBe(2);
  });

  it("suspends a workspace only once the app has suspended_at", async () => {
    const { db } = await withAdmin();
    const deps = testDeps({ db });
    const { instance } = await createInstance(db, admin, { ...base, slug: "d", name: "D", deploymentMode: "shared", ownerEmail: "d@example.com" });
    await runDueJobs(deps);
    const { enqueueJob } = await import("@/lib/control/instances");

    await enqueueJob(db, { instanceId: instance.id, type: "suspend", createdBy: admin.id });
    const [missing] = await runDueJobs(deps);
    expect(missing.result).toMatchObject({ kind: "failed", permanent: true });
    expect((await getInstance(db, instance.id))?.status).toBe("active");

    await db.query("alter table public.workspaces add column suspended_at timestamptz");
    await enqueueJob(db, { instanceId: instance.id, type: "suspend", createdBy: admin.id });
    const [ok] = await runDueJobs(deps);
    expect(ok.result).toEqual({ kind: "succeeded" });
    expect((await getInstance(db, instance.id))?.status).toBe("suspended");
    const [ws] = await db.query<{ suspended: boolean }>(
      "select suspended_at is not null as suspended from public.workspaces where slug = 'd'",
    );
    expect(ws.suspended).toBe(true);
  });
});

describe("dedicated instance provisioning", () => {
  it("creates the project, waits for start-up and manual steps, then sets up the workspace", async () => {
    const { db } = await withAdmin();
    const tenant = await tenantDb();
    const management = fakeManagement(tenant.db);
    const health = fakeHealth({ ok: true, version: "1.2.0" });
    const deps = testDeps({ db, dedicatedDb: tenant.db, management, health });
    const { instance, job } = await createInstance(db, admin, {
      ...base,
      slug: "velky-klient",
      name: "Velký klient",
      deploymentMode: "dedicated",
      ownerEmail: "it@velky.example",
      region: "eu-central-1",
    });

    // 1st run: project created, still starting up
    let [r] = await runDueJobs(deps);
    expect(r.result).toMatchObject({ kind: "waiting", step: "wait_supabase_ready" });
    expect(management.created).toEqual(["socialbridge-velky-klient"]);
    expect((await getJob(db, job.id))?.attempts).toBe(0);

    // 2nd run: project healthy, migrations (without the control plane), keys stored, waits for hosting
    await db.query("update control.provisioning_jobs set run_after = now()");
    [r] = await runDueJobs(deps);
    expect(r.result).toMatchObject({ kind: "waiting", step: "deploy_app" });
    expect(management.applied).toEqual(["20261219180000_workspaces"]);
    expect(await deps.secrets.get(`socialbridge/instance/${instance.id}/service_role_key`)).toBe("service-key");
    const [row] = await db.query<{ intake_token_hash: string }>(
      "select intake_token_hash from control.instances where id = $1::uuid",
      [instance.id],
    );
    const token = await deps.secrets.get(`socialbridge/instance/${instance.id}/intake_token`);
    expect(row.intake_token_hash).toBe(`hash:${token}`);

    // admin fills in hosting; next run waits for the OAuth confirmation
    await db.query(
      "update control.deployments set hosting_project_id = 'prj_1', domain = 'velky.socialbridge.example' where instance_id = $1::uuid",
      [instance.id],
    );
    await db.query("update control.provisioning_jobs set run_after = now()");
    [r] = await runDueJobs(deps);
    expect(r.result).toMatchObject({ kind: "waiting", step: "oauth_redirects" });
    expect(health.calls.at(-1)).toBe("https://velky.socialbridge.example/api/health");

    await db.query(
      `update control.provisioning_jobs set run_after = now(),
         confirmations = '{"oauth_redirects": {"by": "x", "at": "2026-12-19T00:00:00Z"}}'::jsonb`,
    );
    [r] = await runDueJobs(deps);
    expect(r.result).toEqual({ kind: "succeeded" });

    const deployment = await getDeployment(db, instance.id);
    expect(deployment).toMatchObject({
      supabase_project_ref: "abcdefghijklmnopqrst",
      app_version: "1.2.0",
      schema_version: "20261219180000_workspaces",
    });
    expect((await getInstance(db, instance.id))?.status).toBe("active");
    const ws = await tenant.db.query<{ slug: string }>("select slug from public.workspaces");
    expect(ws).toEqual([{ slug: "velky-klient" }]);
  });

  it("does not create a second project after a crash before the ref was saved", async () => {
    const { db } = await withAdmin();
    const tenant = await tenantDb();
    const management = fakeManagement(tenant.db);
    management.created.push("socialbridge-e");
    const deps = testDeps({ db, dedicatedDb: tenant.db, management });
    await createInstance(db, admin, {
      ...base,
      slug: "e",
      name: "E",
      deploymentMode: "dedicated",
      ownerEmail: "e@example.com",
      region: "eu-central-1",
    });
    await runDueJobs(deps);
    expect(management.created).toEqual(["socialbridge-e"]);
  });

  it("fails clearly without Management API access", async () => {
    const { db } = await withAdmin();
    const deps = testDeps({ db, management: null });
    const { instance } = await createInstance(db, admin, {
      ...base,
      slug: "f",
      name: "F",
      deploymentMode: "dedicated",
      ownerEmail: "f@example.com",
      region: "eu-central-1",
    });
    const [r] = await runDueJobs(deps);
    expect(r.result).toMatchObject({ kind: "failed", step: "create_supabase_project", permanent: true });
    expect((await getInstance(db, instance.id))?.status).toBe("failed");
  });
});
