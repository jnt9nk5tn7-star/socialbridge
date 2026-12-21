import { beforeEach, describe, expect, it } from "vitest";
import { MockConnector } from "@/lib/connectors/mock";
import type { WorkerDeps } from "@/lib/worker/deps";
import { runMetricsImport } from "@/lib/worker/metrics";
import { runPublishing } from "@/lib/worker/publish";
import { runTokenRefresh } from "@/lib/worker/tokens";
import { appDb, asUser, pgRpc, seedWorkspace, type Pg } from "./pglite";

let pg: Pg;
let ws: Awaited<ReturnType<typeof seedWorkspace>>;
let deps: WorkerDeps;
const events: { event: string; data: Record<string, unknown> }[] = [];

beforeEach(async () => {
  pg = await appDb();
  ws = await seedWorkspace(pg);
  events.length = 0;
  deps = {
    rpc: pgRpc(pg),
    workerId: "test-worker",
    connectorFor: (network) => new MockConnector(network, "http://localhost:3000"),
    mediaUrl: async (path) => `https://storage.test/${path}`,
    encrypt: (s) => `enc:${s}`,
    decrypt: (s) => s.replace(/^enc:/, ""),
    log: (event, data) => events.push({ event, data }),
  };
});

/** A post due a minute ago, scheduled by the owner, with one variant per given network. */
async function duePost(variants: { network: keyof typeof ws.accounts; caption?: string; format?: string }[]) {
  const asset = await pg.query<{ id: string }>(
    `insert into public.media_assets (workspace_id, storage_path, kind, mime_type) values ($1::uuid, $1::text || '/' || gen_random_uuid() || '.jpg', 'image', 'image/jpeg') returning id`,
    [ws.workspaceId],
  );
  const post = await pg.query<{ id: string }>(
    "insert into public.posts (workspace_id, title, scheduled_at, created_by) values ($1, 'Noc pod hvězdami', now() - interval '1 minute', $2) returning id",
    [ws.workspaceId, ws.owner],
  );
  const postId = post.rows[0].id;
  for (const v of variants) {
    await pg.query(
      "insert into public.post_variants (post_id, social_account_id, caption, format) values ($1, $2, $3, $4)",
      [postId, ws.accounts[v.network], v.caption ?? "Hvězdy nad Šumavou", v.format ?? "photo"],
    );
  }
  await pg.query("insert into public.post_media (post_id, media_asset_id) values ($1, $2)", [postId, asset.rows[0].id]);
  await asUser(pg, ws.owner, (tx) => tx.query("select public.schedule_post($1)", [postId]));
  return postId;
}

async function publications(postId: string) {
  const { rows } = await pg.query<{ network: string; status: string; attempts: number; external_id: string | null; last_error: string | null }>(
    "select network, status, attempts, external_id, last_error from public.publications where post_id = $1 order by network",
    [postId],
  );
  return rows;
}

async function postState(postId: string) {
  const { rows } = await pg.query<{ state: string }>("select state from public.posts where id = $1", [postId]);
  return rows[0].state;
}

/** Makes every waiting publication due now. */
async function fastForward() {
  await pg.query("update public.publications set next_attempt_at = now() - interval '1 second' where status in ('queued', 'processing', 'awaiting_confirmation')");
}

describe("scheduled publishing", () => {
  it("publishes due posts on every network and marks the post published", async () => {
    const postId = await duePost([{ network: "facebook" }, { network: "linkedin", format: "text" }]);
    const result = await runPublishing(deps);
    expect(result).toMatchObject({ claimed: 2, published: 2, failed: 0 });
    const pubs = await publications(postId);
    expect(pubs.every((p) => p.status === "published" && p.external_id?.startsWith("mock-"))).toBe(true);
    expect(await postState(postId)).toBe("published");

    const attempts = await pg.query("select ok from public.publication_attempts");
    expect(attempts.rows).toEqual([{ ok: true }, { ok: true }]);
    // nothing left to do
    expect((await runPublishing(deps)).claimed).toBe(0);
  });

  it("leaves future posts alone", async () => {
    const postId = await duePost([{ network: "facebook" }]);
    await pg.query("update public.posts set scheduled_at = now() + interval '1 hour' where id = $1", [postId]);
    expect((await runPublishing(deps)).claimed).toBe(0);
  });

  it("follows processing videos until they are out", async () => {
    const asset = await pg.query<{ id: string }>(
      `insert into public.media_assets (workspace_id, storage_path, kind, mime_type) values ($1::uuid, $1::text || '/reel.mp4', 'video', 'video/mp4') returning id`,
      [ws.workspaceId],
    );
    const postId = await duePost([{ network: "instagram", format: "reel" }]);
    await pg.query("update public.post_media set media_asset_id = $1 where post_id = $2", [asset.rows[0].id, postId]);

    expect(await runPublishing(deps)).toMatchObject({ deferred: 1 });
    expect((await publications(postId))[0].status).toBe("processing");
    expect(await postState(postId)).toBe("scheduled");

    await fastForward();
    expect(await runPublishing(deps)).toMatchObject({ published: 1 });
    expect(await postState(postId)).toBe("published");
    // the status check is not a new attempt
    expect((await publications(postId))[0].attempts).toBe(1);
  });

  it("retries temporary errors with backoff and gives up after five attempts", async () => {
    const postId = await duePost([{ network: "facebook", caption: "Dnes #mock-fail" }]);
    expect(await runPublishing(deps)).toMatchObject({ retrying: 1 });
    let [pub] = await publications(postId);
    expect(pub).toMatchObject({ status: "queued", attempts: 1 });
    expect((await runPublishing(deps)).claimed).toBe(0); // backing off

    for (let i = 0; i < 4; i++) {
      await fastForward();
      await runPublishing(deps);
    }
    [pub] = await publications(postId);
    expect(pub).toMatchObject({ status: "failed", attempts: 5 });
    expect(pub.last_error).toContain("temporary");
  });

  it("does not retry refused content", async () => {
    const postId = await duePost([{ network: "facebook", caption: "#mock-reject" }]);
    expect(await runPublishing(deps)).toMatchObject({ failed: 1 });
    expect((await publications(postId))[0]).toMatchObject({ status: "failed", attempts: 1 });
  });

  it("refuses content the network would not take, before calling it", async () => {
    const postId = await duePost([{ network: "tiktok", format: "text" }]);
    await runPublishing(deps);
    const [pub] = await publications(postId);
    expect(pub.status).toBe("failed");
    expect(pub.last_error).toContain("nepodporuje");
  });

  it("an expired login flags the profile and keeps the post queued", async () => {
    const postId = await duePost([{ network: "facebook", caption: "#mock-auth" }]);
    await runPublishing(deps);
    expect((await publications(postId))[0]).toMatchObject({ status: "queued", attempts: 0 });
    const acc = await pg.query<{ status: string }>("select status from public.social_accounts where id = $1", [ws.accounts.facebook]);
    expect(acc.rows[0].status).toBe("needs_reauth");
    // not claimed until the profile is connected again
    await fastForward();
    expect((await runPublishing(deps)).claimed).toBe(0);
    const snap = await pg.query<{ s: { connections: { status: string; last_error: string }[] } }>(
      "select public.control_workspace_snapshot($1) as s",
      [ws.workspaceId],
    );
    expect(snap.rows[0].s.connections.find((c) => c.status === "needs_reauth")?.last_error).toContain("expired");
  });

  it("publishes nothing in a suspended workspace", async () => {
    await duePost([{ network: "facebook" }]);
    await pg.query("update public.workspaces set suspended_at = now()");
    expect((await runPublishing(deps)).claimed).toBe(0);
  });

  it("does not republish a publication a crashed worker left behind", async () => {
    const postId = await duePost([{ network: "facebook" }]);
    await pg.query("update public.publications set status = 'publishing', locked_at = now() - interval '1 hour'");
    await runPublishing(deps);
    const [pub] = await publications(postId);
    expect(pub.status).toBe("failed");
    expect(pub.last_error).toContain("interrupted");
  });

  it("renews a token that is about to run out before publishing", async () => {
    await pg.query("update public.social_accounts set token_expires_at = now() + interval '1 minute' where id = $1", [ws.accounts.facebook]);
    const postId = await duePost([{ network: "facebook" }]);
    await runPublishing(deps);
    expect((await publications(postId))[0].status).toBe("published");
    const t = await pg.query<{ access_token_enc: string }>(
      "select access_token_enc from public.social_account_secrets where social_account_id = $1",
      [ws.accounts.facebook],
    );
    expect(t.rows[0].access_token_enc).not.toBe("enc:mock-access");
  });
});

describe("token refresh", () => {
  it("renews tokens that expire soon", async () => {
    await pg.query("update public.social_accounts set token_expires_at = now() + interval '1 day' where id = $1", [ws.accounts.tiktok]);
    expect(await runTokenRefresh(deps)).toEqual({ checked: 1, renewed: 1, failed: 0 });
    const a = await pg.query<{ token_expires_at: Date }>("select token_expires_at from public.social_accounts where id = $1", [ws.accounts.tiktok]);
    expect(a.rows[0].token_expires_at.getTime()).toBeGreaterThan(Date.now() + 30 * 86_400_000);
  });
});

describe("metrics import", () => {
  it("stores the common metrics and the raw answer, once per day", async () => {
    const postId = await duePost([{ network: "instagram" }, { network: "facebook" }]);
    await runPublishing(deps);
    const first = await runMetricsImport(deps);
    expect(first).toMatchObject({ posts: 2, failed: 0 });
    expect(first.accounts).toBe(4);

    const { rows } = await pg.query<{ network: string; reach: string; likes: string; engagement: string; raw: { mock: boolean } }>(
      "select m.network, reach, likes, engagement, raw from public.post_metrics m join public.publications p on p.id = m.publication_id where p.post_id = $1 order by m.network",
      [postId],
    );
    expect(rows).toHaveLength(2);
    expect(Number(rows[0].reach)).toBeGreaterThan(0);
    expect(Number(rows[0].engagement)).toBeGreaterThanOrEqual(Number(rows[0].likes));
    expect(rows[0].raw.mock).toBe(true);

    const followers = await pg.query("select followers from public.account_metrics_daily");
    expect(followers.rows).toHaveLength(4);

    // synced recently: nothing to do; forced again on the same day: overwritten, not duplicated
    expect((await runMetricsImport(deps)).accounts).toBe(0);
    await pg.query("update public.social_accounts set last_analytics_sync_at = null");
    await runMetricsImport(deps);
    expect((await pg.query("select 1 from public.post_metrics")).rows).toHaveLength(2);
  });
});
