import "server-only";
import type { Network } from "@/lib/domain";
import { check, db, type Db } from "./client";
import type { PostResult } from "./types";

/** Latest numbers of each post published between from and to (ISO instants), for the results screens. */
export async function listPostResults(
  params: { workspaceId: string; from: string; to: string; network?: Network },
  client?: Db,
): Promise<PostResult[]> {
  const c = await db(client);
  let q = c
    .from("publications")
    .select("id, post_id, network, published_at, permalink, posts(title)")
    .eq("workspace_id", params.workspaceId)
    .eq("status", "published")
    .gte("published_at", params.from)
    .lt("published_at", params.to)
    .order("published_at", { ascending: false });
  if (params.network) q = q.eq("network", params.network);
  const pubs = check(await q, "publications") as unknown as {
    id: string; post_id: string; network: Network; published_at: string | null; permalink: string | null; posts: { title: string } | null;
  }[];
  if (!pubs.length) return [];
  const metrics = check(
    await c.from("publication_latest_metrics").select("*").in("publication_id", pubs.map((p) => p.id)),
    "metrics",
  );
  const byId = new Map(metrics.map((m) => [m.publication_id, m]));
  return pubs.map((p) => {
    const m = byId.get(p.id);
    return {
      publicationId: p.id,
      postId: p.post_id,
      title: p.posts?.title ?? "",
      network: p.network,
      publishedAt: p.published_at,
      permalink: p.permalink,
      impressions: m?.impressions ?? null,
      reach: m?.reach ?? null,
      views: m?.views ?? null,
      likes: m?.likes ?? null,
      comments: m?.comments ?? null,
      shares: m?.shares ?? null,
      saves: m?.saves ?? null,
      clicks: m?.clicks ?? null,
      engagement: m?.engagement ?? 0,
      capturedOn: m?.captured_on ?? null,
    };
  });
}

/** Followers of each profile per day between from and to (YYYY-MM-DD). */
export async function listAccountGrowth(params: { workspaceId: string; from: string; to: string }, client?: Db) {
  const c = await db(client);
  return check(
    await c
      .from("account_metrics_daily")
      .select("social_account_id, network, day, followers, reach, views")
      .eq("workspace_id", params.workspaceId)
      .gte("day", params.from)
      .lte("day", params.to)
      .order("day"),
    "account metrics",
  );
}
