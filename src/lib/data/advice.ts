import "server-only";
import { ADVICE_AFTER_HOURS, ADVICE_DAYS, computeAdvice, type AdviceSample, type LiveAdvice } from "@/lib/advice";
import type { EditorPost } from "./editor";
import { db, ok, type Db } from "./client";
import { getPublishingSettings } from "./settings";
import { zonedParts } from "./time";

type PublicationRow = { id: string; social_account_id: string; published_at: string; post_variants: { format: string } | null };
type MetricRow = {
  publication_id: string;
  captured_at: string;
  impressions: number | null;
  reach: number | null;
  views: number | null;
  saves: number | null;
  clicks: number | null;
  engagement: number | null;
};

/** Weekday 0–6 (Sunday first) of a local YYYY-MM-DD. */
export function weekdayOf(date: string) {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

/**
 * The published posts of the profiles with their numbers ADVICE_AFTER_HOURS after publication
 * (the first capture after that moment; posts without one are left out).
 */
export async function listAdviceSamples(
  workspaceId: string,
  accountIds: string[],
  timeZone: string,
  client?: Db,
): Promise<Map<string, AdviceSample[]>> {
  const out = new Map<string, AdviceSample[]>(accountIds.map((id) => [id, []]));
  if (!accountIds.length) return out;
  const c = await db(client);
  const since = new Date(Date.now() - ADVICE_DAYS * 86_400_000).toISOString();
  // Page through the publications too: the API returns at most 1000 rows at a time.
  const pubs: PublicationRow[] = [];
  for (let from = 0; ; from += 1000) {
    const rows = (ok(
      await c
        .from("publications")
        .select("id, social_account_id, published_at, post_variants(format)")
        .eq("workspace_id", workspaceId)
        .eq("status", "published")
        .in("social_account_id", accountIds)
        .gte("published_at", since)
        .order("id", { ascending: true })
        .range(from, from + 999),
      "advice publications",
    ) ?? []) as unknown as PublicationRow[];
    pubs.push(...rows);
    if (rows.length < 1000) break;
  }
  if (!pubs.length) return out;

  // One snapshot per publication and day: page through them, the API returns at most 1000 rows at a time.
  const metrics: MetricRow[] = [];
  const ids = pubs.map((p) => p.id);
  const PAGE = 1000;
  for (let i = 0; i < ids.length; i += 100) {
    for (let from = 0; ; from += PAGE) {
      const rows = (ok(
        await c
          .from("post_metrics")
          .select("publication_id, captured_at, impressions, reach, views, saves, clicks, engagement")
          .in("publication_id", ids.slice(i, i + 100))
          .order("publication_id", { ascending: true })
          .order("captured_at", { ascending: true })
          .range(from, from + PAGE - 1),
        "advice metrics",
      ) ?? []) as unknown as MetricRow[];
      metrics.push(...rows);
      if (rows.length < PAGE) break;
    }
  }
  const byPublication = new Map<string, MetricRow[]>();
  for (const m of metrics) byPublication.set(m.publication_id, [...(byPublication.get(m.publication_id) ?? []), m]);

  for (const p of pubs) {
    const after = new Date(p.published_at).getTime() + ADVICE_AFTER_HOURS * 3_600_000;
    const m = (byPublication.get(p.id) ?? []).find((row) => new Date(row.captured_at).getTime() >= after);
    if (!m || !p.post_variants) continue;
    const local = zonedParts(p.published_at, timeZone);
    out.get(p.social_account_id)?.push({
      format: p.post_variants.format,
      weekday: weekdayOf(local.date),
      hour: Number(local.time.slice(0, 2)),
      impressions: m.impressions,
      reach: m.reach,
      views: m.views,
      saves: m.saves,
      clicks: m.clicks,
      engagement: m.engagement,
    });
  }
  return out;
}

/** Advice of each variant for each weekday (index 0 = Sunday); null where there is too little data. */
export type PostAdvice = Record<string, (LiveAdvice | null)[]>;

/**
 * Recommended times of a post's variants (O01), for every weekday so the page can switch days
 * without asking again. Empty when "Navrhovat čas vydání" is off in the publishing settings.
 */
export async function getPostAdvice(post: EditorPost, client?: Db): Promise<PostAdvice> {
  const c = await db(client);
  const settings = await getPublishingSettings(post.workspaceId, c);
  if (!settings.rules.hint) return {};
  const samples = await listAdviceSamples(post.workspaceId, [...new Set(post.variants.map((v) => v.socialAccountId))], post.timeZone, c);
  return Object.fromEntries(
    post.variants.map((v) => [
      v.id,
      Array.from({ length: 7 }, (_, weekday) =>
        computeAdvice({ network: v.network, format: v.format, weekday, samples: samples.get(v.socialAccountId) ?? [] }),
      ),
    ]),
  );
}
