import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { slugFor } from "@/lib/data/workspaces";
import { appDb, asUser, seedUser, seedWorkspace, type Pg } from "./pglite";

let pg: Pg;

beforeEach(async () => {
  pg = await appDb();
});

/** What createWorkspace sends: the id is made by the app, the row is not read back. */
async function createAs(userId: string, name: string) {
  const id = randomUUID();
  await asUser(pg, userId, (tx) =>
    tx.query("insert into public.workspaces (id, name, slug, country_code, time_zone, created_by) values ($1, $2, $3, 'CZ', 'Europe/Prague', $4)", [
      id,
      name,
      slugFor(name),
      userId,
    ]),
  );
  return id;
}

describe("first workspace of a new account", () => {
  it("makes the creator its owner and starts empty", async () => {
    const user = await seedUser(pg, "nova@firma.cz");
    const before = await asUser(pg, user, (tx) => tx.query("select * from public.workspace_members"));
    expect(before.rows).toHaveLength(0);

    const id = await createAs(user, "Špaček Digital");
    const members = await asUser(pg, user, (tx) => tx.query<{ role: string }>("select role from public.workspace_members where workspace_id = $1", [id]));
    expect(members.rows.map((r) => r.role)).toEqual(["owner"]);
    for (const table of ["posts", "social_accounts", "campaigns", "media_assets"]) {
      const rows = await asUser(pg, user, (tx) => tx.query(`select * from public.${table} where workspace_id = $1`, [id]));
      expect(rows.rows, table).toHaveLength(0);
    }
  });

  it("is invisible to other accounts", async () => {
    const user = await seedUser(pg, "nova@firma.cz");
    const id = await createAs(user, "Špaček Digital");
    const other = await seedWorkspace(pg, "jih");
    const seen = await asUser(pg, other.owner, (tx) => tx.query("select * from public.workspaces where id = $1", [id]));
    expect(seen.rows).toHaveLength(0);
  });

  it("cannot be created for someone else", async () => {
    const user = await seedUser(pg, "nova@firma.cz");
    const victim = await seedUser(pg, "jiny@firma.cz");
    await expect(
      asUser(pg, user, (tx) =>
        tx.query("insert into public.workspaces (id, name, slug, created_by) values ($1, 'Cizí', 'cizi-1', $2)", [randomUUID(), victim]),
      ),
    ).rejects.toThrow();
  });
});

describe("slugFor", () => {
  it("strips diacritics and keeps the slug format", () => {
    const slug = slugFor("Špaček Digital – Česko!");
    expect(slug).toMatch(/^spacek-digital-cesko-[a-f0-9]{6}$/);
    expect(slugFor("…")).toMatch(/^prostor-[a-f0-9]{6}$/);
  });
});
