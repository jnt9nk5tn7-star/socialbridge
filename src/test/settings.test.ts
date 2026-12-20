import { beforeEach, describe, expect, it } from "vitest";
import { MockConnector } from "@/lib/connectors/mock";
import type { WorkerDeps } from "@/lib/worker/deps";
import { runPublishing } from "@/lib/worker/publish";
import { appDb, asUser, pgRpc, seedUser, seedWorkspace, type Pg } from "./pglite";

let pg: Pg;
let ws: Awaited<ReturnType<typeof seedWorkspace>>;

beforeEach(async () => {
  pg = await appDb();
  ws = await seedWorkspace(pg);
});

describe("team", () => {
  it("lists members with their e-mail, owner first", async () => {
    const rows = await asUser(pg, ws.editor, (tx) =>
      tx.query<{ email: string; role: string }>("select email, role from public.workspace_team($1)", [ws.workspaceId]),
    );
    expect(rows.rows.map((r) => r.role)).toEqual(["owner", "editor", "approver"]);
    expect(rows.rows[0].email).toBe("owner@sever.test");
  });

  it("shows nothing to outsiders", async () => {
    const other = await seedWorkspace(pg, "jih");
    const rows = await asUser(pg, other.owner, (tx) => tx.query("select * from public.workspace_team($1)", [ws.workspaceId]));
    expect(rows.rows).toHaveLength(0);
  });

  it("lets admins change role, profiles and access, but not the owner's or their own", async () => {
    await asUser(pg, ws.owner, (tx) =>
      tx.query("select public.update_workspace_member($1, $2, 'analyst', '{instagram,facebook}', true)", [ws.workspaceId, ws.editor]),
    );
    const { rows } = await pg.query<{ role: string; networks: string; suspended_at: Date | null }>(
      "select role, networks::text, suspended_at from public.workspace_members where user_id = $1",
      [ws.editor],
    );
    expect(rows[0]).toMatchObject({ role: "analyst", networks: "{instagram,facebook}" });
    expect(rows[0].suspended_at).not.toBeNull();

    await expect(
      asUser(pg, ws.approver, (tx) => tx.query("select public.update_workspace_member($1, $2, 'admin')", [ws.workspaceId, ws.owner])),
    ).rejects.toThrow();
    await expect(
      asUser(pg, ws.owner, (tx) => tx.query("select public.update_workspace_member($1, $2, 'editor')", [ws.workspaceId, ws.owner])),
    ).rejects.toThrow();
  });

  it("lets a publisher edit content", async () => {
    const publisher = await seedUser(pg, "pub@sever.test");
    await pg.query("insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'publisher')", [ws.workspaceId, publisher]);
    const { rows } = await asUser(pg, publisher, (tx) => tx.query<{ ok: boolean }>("select public.can_edit_content($1) as ok", [ws.workspaceId]));
    expect(rows[0].ok).toBe(true);
  });
});

describe("invitations", () => {
  it("become a membership when the invited person signs in", async () => {
    await asUser(pg, ws.owner, (tx) =>
      tx.query("insert into public.workspace_invitations (workspace_id, email, full_name, role, networks, invited_by) values ($1, 'Eva@Studio.test', 'Eva Slámová', 'editor', '{linkedin}', $2)", [
        ws.workspaceId,
        ws.owner,
      ]),
    );
    const eva = await seedUser(pg, "eva@studio.test");
    expect((await pg.query("select 1 from public.workspace_members where user_id = $1", [eva])).rows).toHaveLength(0);

    await pg.query("update auth.users set last_sign_in_at = now() where id = $1", [eva]);
    const member = await pg.query<{ role: string; networks: string }>(
      "select role, networks::text from public.workspace_members where user_id = $1",
      [eva],
    );
    expect(member.rows[0]).toEqual({ role: "editor", networks: "{linkedin}" });
    const inv = await pg.query<{ status: string }>("select status from public.workspace_invitations");
    expect(inv.rows[0].status).toBe("accepted");
    const profile = await pg.query<{ full_name: string }>("select full_name from public.profiles where id = $1", [eva]);
    expect(profile.rows[0].full_name).toBe("Eva Slámová");
  });

  it("are managed only by owners and admins", async () => {
    await expect(
      asUser(pg, ws.editor, (tx) =>
        tx.query("insert into public.workspace_invitations (workspace_id, email) values ($1, 'x@y.test')", [ws.workspaceId]),
      ),
    ).rejects.toThrow();
  });
});

describe("pausing a profile", () => {
  async function duePost() {
    const post = await pg.query<{ id: string }>(
      "insert into public.posts (workspace_id, title, scheduled_at, created_by) values ($1, 'Text', now() - interval '1 minute', $2) returning id",
      [ws.workspaceId, ws.owner],
    );
    const postId = post.rows[0].id;
    await pg.query("insert into public.post_variants (post_id, social_account_id, caption, format) values ($1, $2, 'Ahoj', 'text')", [
      postId,
      ws.accounts.linkedin,
    ]);
    await asUser(pg, ws.owner, (tx) => tx.query("select public.schedule_post($1)", [postId]));
    return postId;
  }

  const deps = (): WorkerDeps => ({
    rpc: pgRpc(pg),
    workerId: "test",
    connectorFor: (network) => new MockConnector(network, "http://localhost:3000"),
    mediaUrl: async (p) => p,
    encrypt: (s) => `enc:${s}`,
    decrypt: (s) => s.replace(/^enc:/, ""),
    log: () => {},
  });

  it("holds its publications and fails the missed ones on resume", async () => {
    await asUser(pg, ws.owner, (tx) => tx.query("select public.set_social_account_publishing($1, true)", [ws.accounts.linkedin]));
    const postId = await duePost();
    const result = await runPublishing(deps());
    expect(result).toMatchObject({ claimed: 0 });
    const held = await pg.query<{ status: string }>("select status from public.publications where post_id = $1", [postId]);
    expect(held.rows[0].status).toBe("queued");

    await asUser(pg, ws.owner, (tx) => tx.query("select public.set_social_account_publishing($1, false)", [ws.accounts.linkedin]));
    const after = await pg.query<{ status: string }>("select status from public.publications where post_id = $1", [postId]);
    expect(after.rows[0].status).toBe("failed");
  });

  it("is only for owners and admins", async () => {
    await expect(
      asUser(pg, ws.editor, (tx) => tx.query("select public.set_social_account_publishing($1, true)", [ws.accounts.linkedin])),
    ).rejects.toThrow();
  });
});
