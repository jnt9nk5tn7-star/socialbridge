import { beforeEach, describe, expect, it } from "vitest";
import { appDb, asUser, seedWorkspace, type Pg } from "./pglite";

let pg: Pg;
let ws: Awaited<ReturnType<typeof seedWorkspace>>;

async function newPost(userId: string, scheduledAt: string | null = "2027-01-10T09:00:00Z") {
  return asUser(pg, userId, async (tx) => {
    const { rows } = await tx.query<{ id: string }>(
      "insert into public.posts (workspace_id, title, scheduled_at, created_by) values ($1, 'Noc pod hvězdami', $2, $3) returning id",
      [ws.workspaceId, scheduledAt, userId],
    );
    const postId = rows[0].id;
    await tx.query(
      "insert into public.post_variants (post_id, social_account_id, caption) values ($1, $2, 'Hvězdy nad Šumavou'), ($1, $3, 'Text pro LinkedIn')",
      [postId, ws.accounts.instagram, ws.accounts.linkedin],
    );
    return postId;
  });
}

beforeEach(async () => {
  pg = await appDb();
  ws = await seedWorkspace(pg);
});

describe("content schema", () => {
  it("variants take the network of their profile", async () => {
    const postId = await newPost(ws.editor);
    const { rows } = await pg.query<{ network: string }>(
      "select network from public.post_variants where post_id = $1 order by network",
      [postId],
    );
    expect(rows.map((r) => r.network)).toEqual(["instagram", "linkedin"]);
  });

  it("members of other workspaces see nothing", async () => {
    await newPost(ws.editor);
    const other = await seedWorkspace(pg, "jih");
    const seen = await asUser(pg, other.owner, (tx) => tx.query("select * from public.posts"));
    expect(seen.rows).toHaveLength(0);
    const accounts = await asUser(pg, other.owner, (tx) => tx.query("select * from public.social_accounts"));
    expect(accounts.rows).toHaveLength(4);
  });

  it("nobody but the server reads tokens", async () => {
    const rows = await asUser(pg, ws.owner, (tx) => tx.query("select * from public.social_account_secrets"));
    expect(rows.rows).toHaveLength(0);
  });

  it("approvers cannot write content", async () => {
    await expect(newPost(ws.approver)).rejects.toThrow();
  });

  it("clients cannot set the state directly", async () => {
    const postId = await newPost(ws.editor);
    await expect(
      asUser(pg, ws.editor, (tx) => tx.query("update public.posts set state = 'published' where id = $1", [postId])),
    ).rejects.toThrow(/post state changes only/);
  });

  it("suspended workspaces lock members out", async () => {
    await newPost(ws.editor);
    await pg.query("update public.workspaces set suspended_at = now() where id = $1", [ws.workspaceId]);
    const seen = await asUser(pg, ws.editor, (tx) => tx.query("select * from public.posts"));
    expect(seen.rows).toHaveLength(0);
  });
});

describe("approval workflow", () => {
  it("submit → approve schedules the post and queues one publication per variant", async () => {
    const postId = await newPost(ws.editor);
    await asUser(pg, ws.editor, (tx) => tx.query("select public.submit_post_for_approval($1)", [postId]));
    await expect(
      asUser(pg, ws.editor, (tx) => tx.query("select public.decide_post_approval($1, 'approved')", [postId])),
    ).rejects.toThrow(/cannot approve/);
    await asUser(pg, ws.approver, (tx) => tx.query("select public.decide_post_approval($1, 'approved')", [postId]));

    const post = await pg.query<{ state: string }>("select state from public.posts where id = $1", [postId]);
    expect(post.rows[0].state).toBe("scheduled");
    const pubs = await pg.query<{ status: string; network: string }>(
      "select status, network from public.publications where post_id = $1 order by network",
      [postId],
    );
    expect(pubs.rows).toEqual([
      { status: "queued", network: "instagram" },
      { status: "queued", network: "linkedin" },
    ]);
  });

  it("requested changes need a comment and send the post back", async () => {
    const postId = await newPost(ws.editor);
    await asUser(pg, ws.editor, (tx) => tx.query("select public.submit_post_for_approval($1)", [postId]));
    await expect(
      asUser(pg, ws.approver, (tx) => tx.query("select public.decide_post_approval($1, 'changes_requested')", [postId])),
    ).rejects.toThrow(/say what should change/);
    await asUser(pg, ws.approver, (tx) =>
      tx.query("select public.decide_post_approval($1, 'changes_requested', 'Kratší text')", [postId]),
    );
    const post = await pg.query<{ state: string }>("select state from public.posts where id = $1", [postId]);
    expect(post.rows[0].state).toBe("changes_requested");
    const comments = await pg.query("select body from public.post_comments where post_id = $1", [postId]);
    expect(comments.rows).toEqual([{ body: "Kratší text" }]);
  });

  it("editors cannot skip approval, owners can", async () => {
    const postId = await newPost(ws.editor);
    await expect(
      asUser(pg, ws.editor, (tx) => tx.query("select public.schedule_post($1)", [postId])),
    ).rejects.toThrow(/requires approval/);
    await asUser(pg, ws.owner, (tx) => tx.query("select public.schedule_post($1)", [postId]));
    const post = await pg.query<{ state: string }>("select state from public.posts where id = $1", [postId]);
    expect(post.rows[0].state).toBe("scheduled");
  });

  it("moving a scheduled post moves its publications; unscheduling cancels them", async () => {
    const postId = await newPost(ws.owner);
    await asUser(pg, ws.owner, (tx) => tx.query("select public.schedule_post($1)", [postId]));
    await asUser(pg, ws.owner, (tx) =>
      tx.query("update public.posts set scheduled_at = '2027-01-12T10:00:00Z' where id = $1", [postId]),
    );
    const moved = await pg.query<{ next_attempt_at: Date }>(
      "select next_attempt_at from public.publications where post_id = $1",
      [postId],
    );
    expect(moved.rows.every((r) => r.next_attempt_at.toISOString() === "2027-01-12T10:00:00.000Z")).toBe(true);

    await asUser(pg, ws.owner, (tx) => tx.query("select public.unschedule_post($1)", [postId]));
    const pubs = await pg.query<{ status: string }>("select status from public.publications where post_id = $1", [postId]);
    expect(pubs.rows.every((r) => r.status === "canceled")).toBe(true);
    // scheduling again creates fresh publications
    await asUser(pg, ws.owner, (tx) => tx.query("select public.schedule_post($1)", [postId]));
    const again = await pg.query("select 1 from public.publications where post_id = $1 and status = 'queued'", [postId]);
    expect(again.rows).toHaveLength(2);
  });

  it("worker functions are closed to signed-in users", async () => {
    await expect(
      asUser(pg, ws.owner, (tx) => tx.query("select * from public.worker_claim_publications('x')")),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("admin snapshot", () => {
  it("follows the contract shape", async () => {
    const { rows } = await pg.query<{ s: Record<string, Record<string, unknown>> }>(
      "select public.control_workspace_snapshot($1) as s",
      [ws.workspaceId],
    );
    expect(rows[0].s.usage).toMatchObject({ users: 3, connected_profiles: 4, posts_scheduled: 0 });
    expect(rows[0].s.publishing).toMatchObject({ overdue: 0, attempts_24h: 0, failures_24h: 0 });
    expect(rows[0].s.connections).toHaveLength(4);
  });
});

describe("inquiries", () => {
  it("anyone can submit, nobody but the server reads", async () => {
    const insert = (role: string) =>
      pg.transaction(async (tx) => {
        await tx.query(`set local role ${role}`);
        await tx.query(
          "insert into public.inquiries (team_size, profile_count, contact_name, contact_email, organization) values ('2-5', '4-10', 'Jana', 'jana@example.cz', 'Sever')",
        );
      });
    await insert("anon");
    await insert("authenticated");
    await expect(
      pg.transaction(async (tx) => {
        await tx.query("set local role anon");
        return tx.query("select * from public.inquiries");
      }),
    ).rejects.toThrow(/permission denied/);
    await expect(
      pg.transaction(async (tx) => {
        await tx.query("set local role anon");
        await tx.query("insert into public.inquiries (contact_name, contact_email, organization, status) values ('x', 'x@y.cz', 'o', 'won')");
      }),
    ).rejects.toThrow(/row-level security/);
    const all = await pg.query("select status from public.inquiries");
    expect(all.rows).toEqual([{ status: "new" }, { status: "new" }]);
  });
});

describe("per-network times", () => {
  it("a variant with its own time is published then, and follows its own changes", async () => {
    const postId = await newPost(ws.owner);
    await asUser(pg, ws.owner, (tx) =>
      tx.query("update public.post_variants set scheduled_at = '2027-01-10T15:00:00Z' where post_id = $1 and network = 'linkedin'", [postId]),
    );
    await asUser(pg, ws.owner, (tx) => tx.query("select public.schedule_post($1)", [postId]));
    const at = async () =>
      (await pg.query<{ network: string; next_attempt_at: Date }>(
        "select network, next_attempt_at from public.publications where post_id = $1 and status = 'queued' order by network",
        [postId],
      )).rows.map((r) => [r.network, r.next_attempt_at.toISOString()]);
    expect(await at()).toEqual([
      ["instagram", "2027-01-10T09:00:00.000Z"],
      ["linkedin", "2027-01-10T15:00:00.000Z"],
    ]);
    // moving the post moves only the variant without its own time
    await asUser(pg, ws.owner, (tx) => tx.query("update public.posts set scheduled_at = '2027-01-11T09:00:00Z' where id = $1", [postId]));
    await asUser(pg, ws.owner, (tx) =>
      tx.query("update public.post_variants set scheduled_at = '2027-01-11T16:00:00Z' where post_id = $1 and network = 'linkedin'", [postId]),
    );
    expect(await at()).toEqual([
      ["instagram", "2027-01-11T09:00:00.000Z"],
      ["linkedin", "2027-01-11T16:00:00.000Z"],
    ]);
  });
});
