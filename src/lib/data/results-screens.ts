import "server-only";
import type { Network, PostFormat, PostState } from "@/lib/domain";
import { NETWORKS } from "@/lib/domain";
import type { PublicationStatus } from "@/lib/supabase/database.types";
import type { PlanResultsSummary, PostMedia, PostRecord, PostRecordPanel, ResultPeriod } from "@/lib/domain-results";
import {
  buildPlanSummary,
  firstWindow,
  NETWORK_GOALS,
  periodRange,
  type BrandContext,
  type MetricValues,
  type ResultRow,
} from "@/lib/results/build";
import { addDaysKey, dayLabel, formatCount, formatPercent } from "@/lib/results/format";
import { db, ok, signedUrls, type Db } from "./client";
import { planFormat, variantState as variantStateOf } from "./map";
import { zonedParts } from "./time";

/**
 * Data of the results screens ("Výsledky", report, comparison, post details): the published
 * variants of a workspace with their numbers from the first 72 hours. The arithmetic and the
 * wording live in src/lib/results/build.ts.
 */

type PublicationJoin = {
  id: string;
  post_id: string;
  variant_id: string;
  network: Network;
  published_at: string | null;
  posts: { title: string } | null;
  post_variants: { format: string; caption: string } | null;
  social_accounts: { name: string; handle: string | null } | null;
};

type MetricRow = MetricValues & { publication_id: string; captured_on: string };

const METRIC_COLUMNS = "publication_id, captured_on, impressions, reach, views, likes, comments, shares, saves, clicks";

function toValues(m: MetricRow | null): MetricValues | null {
  if (!m) return null;
  const { impressions, reach, views, likes, comments, shares, saves, clicks } = m;
  return { impressions, reach, views, likes, comments, shares, saves, clicks };
}

/** Thumbnails of posts: the first picture shared by all variants, else the variant's own. */
async function thumbnails(c: Db, postIds: string[]) {
  const out = new Map<string, string>();
  if (!postIds.length) return out;
  const media = ok(
    await c.from("post_media").select("post_id, variant_id, position, media_assets(storage_path, kind)").in("post_id", postIds),
    "post media",
  ) as unknown as { post_id: string; variant_id: string | null; position: number; media_assets: { storage_path: string; kind: string } | null }[] | null;
  const best = new Map<string, { path: string; rank: number }>();
  for (const m of media ?? []) {
    if (m.media_assets?.kind !== "image") continue;
    const rank = (m.variant_id ? 1000 : 0) + m.position;
    const prev = best.get(m.post_id);
    if (!prev || rank < prev.rank) best.set(m.post_id, { path: m.media_assets.storage_path, rank });
  }
  const urls = await signedUrls(c, [...best.values()].map((b) => b.path));
  for (const [postId, b] of best) out.set(postId, urls.get(b.path) ?? "");
  return out;
}

/**
 * Published variants whose local publishing day falls between from and to (YYYY-MM-DD), with
 * their first-72-hour numbers. Covers the selected and the previous period in one call.
 */
export async function listResultRows(
  params: { workspaceId: string; timeZone: string; from: string; to: string; network?: Network },
  client?: Db,
): Promise<ResultRow[]> {
  const c = await db(client);
  const gte = `${addDaysKey(params.from, -1)}T00:00:00Z`;
  const lt = `${addDaysKey(params.to, 2)}T00:00:00Z`;
  let q = c
    .from("publications")
    .select("id, post_id, variant_id, network, published_at, posts(title), post_variants(format, caption), social_accounts(name, handle)")
    .eq("workspace_id", params.workspaceId)
    .eq("status", "published")
    .gte("published_at", gte)
    .lt("published_at", lt)
    .order("published_at");
  if (params.network) q = q.eq("network", params.network);
  const pubs = (ok(await q, "publications") ?? []) as unknown as PublicationJoin[];
  if (!pubs.length) return [];

  const ids = pubs.map((p) => p.id);
  const metricRows: MetricRow[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ok(await c.from("post_metrics").select(METRIC_COLUMNS).in("publication_id", ids.slice(i, i + 200)), "metrics");
    metricRows.push(...((chunk ?? []) as unknown as MetricRow[]));
  }
  const byPub = new Map<string, MetricRow[]>();
  for (const m of metricRows) byPub.set(m.publication_id, [...(byPub.get(m.publication_id) ?? []), m]);
  const thumbs = await thumbnails(c, [...new Set(pubs.map((p) => p.post_id))]);

  const rows: ResultRow[] = [];
  for (const p of pubs) {
    if (!p.published_at) continue;
    const { date, time } = zonedParts(p.published_at, params.timeZone);
    if (date < params.from || date > params.to) continue;
    const window = firstWindow(p.published_at, byPub.get(p.id) ?? []);
    const format = p.post_variants?.format ?? "photo";
    rows.push({
      publicationId: p.id,
      postId: p.post_id,
      variantId: p.variant_id,
      title: p.posts?.title ?? "",
      network: p.network,
      format: (["photo", "carousel", "reel", "video", "story", "text", "link", "document"].includes(format) ? format : "photo") as ResultRow["format"],
      date,
      time,
      publishedAt: p.published_at,
      image: thumbs.get(p.post_id) ?? "",
      caption: p.post_variants?.caption ?? "",
      account: { name: p.social_accounts?.name ?? "", handle: p.social_accounts?.handle ?? null },
      metrics: toValues(window.metrics),
      complete: window.complete,
    });
  }
  return rows;
}

/** Networks with a connected profile, in the app's order. */
export async function listConnectedNetworks(workspaceId: string, client?: Db): Promise<Network[]> {
  const c = await db(client);
  const rows = (ok(await c.from("social_accounts").select("network").eq("workspace_id", workspaceId).neq("status", "revoked"), "accounts") ??
    []) as { network: Network }[];
  const set = new Set(rows.map((r) => r.network));
  return NETWORKS.filter((n) => set.has(n));
}

// --- One post (screens 30–40) ---------------------------------------------------------------------

type VariantJoin = {
  id: string;
  post_id: string;
  network: Network;
  format: string;
  caption: string;
  scheduled_at: string | null;
  social_accounts: { name: string; status: string } | null;
  posts: {
    id: string;
    workspace_id: string;
    title: string;
    state: PostState;
    scheduled_at: string | null;
    published_at: string | null;
    created_by: string | null;
    campaigns: { name: string } | null;
    post_approvals: { decided_at: string | null; decided_by: string | null; decision: string | null }[];
  } | null;
  publications: { id: string; status: PublicationStatus; published_at: string | null; created_at: string }[];
};

/** "VÝCHOD / NAD LEDOVCEM": a typographic tile for posts without a picture. */
function tileFor(title: string, network: Network): PostMedia {
  const words = (title || "Bez názvu").toUpperCase().split(/\s+/);
  const half = Math.ceil(words.length / 2);
  const lines: [string, string] = [words.slice(0, half).join(" ").slice(0, 12), words.slice(half).join(" ").slice(0, 12)];
  return { tile: { lines, tone: network === "linkedin" ? "espresso" : "apricot" } };
}

/**
 * A post opened from the plan (variant id) or from the results (publication id): its content
 * on the left and, on the right, its results or how it will be released.
 */
export async function getPostRecord(
  params: { workspaceId: string; timeZone: string; variantId?: string; publicationId?: string; now?: Date },
  client?: Db,
): Promise<(PostRecord & { publicationId: string | null; variantId: string; postId: string }) | null> {
  const c = await db(client);
  let variantId = params.variantId;
  if (!variantId && params.publicationId) {
    const pub = ok(await c.from("publications").select("variant_id").eq("id", params.publicationId).eq("workspace_id", params.workspaceId).maybeSingle(), "publication");
    variantId = (pub as { variant_id: string } | null)?.variant_id;
  }
  if (!variantId) return null;

  const row = ok(
    await c
      .from("post_variants")
      .select(
        `id, post_id, network, format, caption, scheduled_at,
         social_accounts(name, status),
         posts(id, workspace_id, title, state, scheduled_at, published_at, created_by, campaigns(name), post_approvals(decided_at, decided_by, decision)),
         publications(id, status, published_at, created_at)`,
      )
      .eq("id", variantId)
      .maybeSingle(),
    "variant",
  ) as unknown as VariantJoin | null;
  if (!row?.posts || row.posts.workspace_id !== params.workspaceId) return null;
  const post = row.posts;

  const publication = [...row.publications].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
  const when = publication?.published_at ?? row.scheduled_at ?? post.published_at ?? post.scheduled_at ?? new Date().toISOString();
  const { date, time } = zonedParts(when, params.timeZone);

  const approved = post.post_approvals
    .filter((a) => a.decision === "approved" && a.decided_at)
    .sort((a, b) => (b.decided_at ?? "").localeCompare(a.decided_at ?? ""))[0];
  const people = [post.created_by, approved?.decided_by].filter((x): x is string => !!x);
  const profiles = people.length
    ? ((ok(await c.from("profiles").select("id, full_name").in("id", people), "profiles") ?? []) as { id: string; full_name: string }[])
    : [];
  const nameOf = (id: string | null | undefined) => profiles.find((p) => p.id === id)?.full_name?.trim() || "";

  const thumbs = await thumbnails(c, [post.id]);
  const image = thumbs.get(post.id);
  const format = planFormat(row.format as never) as PostFormat;
  const now = params.now ?? new Date();

  let panel: PostRecordPanel;
  const variantState: PostState = variantStateOf(post.state, publication?.status);
  if (publication?.status === "published" && publication.published_at) {
    const metrics = ok(await c.from("post_metrics").select(METRIC_COLUMNS).eq("publication_id", publication.id), "metrics") as unknown as MetricRow[] | null;
    const window = firstWindow(publication.published_at, metrics ?? []);
    const hours = (now.getTime() - Date.parse(publication.published_at)) / 3_600_000;
    const goal = NETWORK_GOALS[row.network];
    const v = window.metrics;
    const pick = (key: keyof MetricValues) => (v ? (v[key] ?? 0) : 0);
    const main = v ? (pick(goal.main.key) || pick("impressions") || pick("views")) : 0;
    const second = pick(goal.second.key);
    const num = goal.rate.num === "interactions" ? pick("likes") + pick("comments") + pick("shares") + pick("saves") : pick(goal.rate.num);
    const den = pick(goal.rate.den) || main;
    const asOf = zonedParts(now, params.timeZone);
    panel = {
      kind: "performance",
      window: !v ? (hours < 72 ? "live" : "missing") : window.complete ? "72h" : "live",
      asOf: `${dayLabel(asOf.date)} ve ${asOf.time.replace(/^0/, "")}`,
      metrics: [
        { label: goal.main.short, value: v ? formatCount(main) : "–" },
        { label: goal.second.label, value: v ? formatCount(second) : "–" },
        { label: goal.rate.label, value: v && den ? formatPercent(num / den) : "–" },
      ],
    };
  } else if (post.state === "draft" || post.state === "changes_requested") {
    panel = { kind: "release", mode: "draft", approval: "Zatím neodesláno" };
  } else if (post.state === "pending_approval") {
    panel = { kind: "release", mode: "pending", approval: "Odesláno ke schválení" };
  } else {
    const access = row.social_accounts?.status;
    const approval = approved
      ? `${nameOf(approved.decided_by) || "Schváleno"}   ·   ${dayLabel(zonedParts(approved.decided_at!, params.timeZone).date)}`
      : "Bez schválení";
    panel = { kind: "release", mode: access && access !== "active" ? "missing_access" : "ready", approval };
  }

  return {
    slug: row.id,
    postId: post.id,
    variantId: row.id,
    publicationId: publication?.status === "published" ? publication.id : null,
    title: post.title || "Bez názvu",
    network: row.network,
    format,
    state: variantState,
    date,
    time,
    media: image ? { image } : tileFor(post.title, row.network),
    caption: row.caption,
    campaign: post.campaigns?.name ?? "Bez kampaně",
    author: nameOf(post.created_by) || "Neznámý autor",
    brand: row.social_accounts?.name,
    panel,
  };
}


// --- Screens ---------------------------------------------------------------------------------------

type WorkspaceRef = { id: string; name: string; timeZone: string };

/**
 * Everything a results screen of one period needs: the rows of the selected and the previous
 * period, the connected networks and the context for the wording.
 */
export async function loadResults(workspace: WorkspaceRef, period: ResultPeriod, client?: Db) {
  const today = zonedParts(new Date(), workspace.timeZone).date;
  const r = periodRange(today, period);
  const [rows, networks] = await Promise.all([
    listResultRows({ workspaceId: workspace.id, timeZone: workspace.timeZone, from: r.prevFrom, to: r.to }, client),
    listConnectedNetworks(workspace.id, client),
  ]);
  const ctx: BrandContext = { brand: workspace.name, today };
  return { rows, networks, ctx };
}

/** The network a results page shows: the one asked for, else Instagram, else the first connected. */
export function pickNetwork(asked: Network | undefined, networks: Network[]): Network {
  if (asked) return asked;
  if (networks.includes("instagram") || !networks.length) return "instagram";
  return networks[0];
}

/** Results strips under the plan, one per connected network. */
export async function listPlanResultSummaries(workspace: WorkspaceRef, client?: Db) {
  const { rows, networks, ctx } = await loadResults(workspace, "28", client);
  const out: Partial<Record<Network, PlanResultsSummary>> = {};
  for (const network of networks) {
    const summary = buildPlanSummary(rows, network, ctx);
    if (summary) out[network] = summary;
  }
  return out;
}
