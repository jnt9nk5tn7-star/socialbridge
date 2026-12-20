import { BRAND_RESULTS, RESULTS, resultPostHref, withPeriod } from "@/components/results/routes";
import { NETWORK_LABEL, type Network, type PostFormat } from "@/lib/domain";
import type {
  BrandNetworkRow,
  BrandResults,
  ChartBucket,
  ChartMetric,
  MetricTile,
  NetworkReport,
  NetworkResults,
  PlanResultsSummary,
  PostResult,
  RankLabels,
  RankedPost,
  ResultChart,
  ResultPeriod,
} from "@/lib/domain-results";
import {
  addDaysKey,
  dayLabel,
  formatCount,
  formatPercent,
  formatTick,
  longWhen,
  networksLabel,
  niceMax,
  outOf,
  percentDelta,
  pointDelta,
  postsOf,
  postsWord,
  rangeLabel,
  shortWhen,
} from "./format";

/**
 * Builds the results screens' shapes (src/lib/domain-results.ts) from the stored metrics of
 * published posts. Pure: the data layer loads the rows, this file does the arithmetic and the
 * Czech wording, so the tests can run it without a database.
 */

export type MetricKey = "impressions" | "reach" | "views" | "likes" | "comments" | "shares" | "saves" | "clicks";
export type MetricValues = Record<MetricKey, number | null>;

/** One published network variant and its numbers from the first 72 hours (or so far). */
export type ResultRow = {
  publicationId: string;
  postId: string;
  variantId: string;
  title: string;
  network: Network;
  format: PostFormat | "text" | "link" | "document";
  /** Local date and time of publishing in the workspace's time zone. */
  date: string;
  time: string;
  publishedAt: string;
  image: string;
  caption: string;
  account: { name: string; handle: string | null };
  /** null until the first metrics arrive. */
  metrics: MetricValues | null;
  /** All 72 hours are in. */
  complete: boolean;
};

/** The snapshot that closes the first 72 hours, or the latest before that; complete once day +3 is in. */
export function firstWindow<T extends { captured_on: string }>(publishedAt: string, rows: T[]) {
  const day = publishedAt.slice(0, 10);
  const close = addDaysKey(day, 3);
  const sorted = [...rows].sort((a, b) => a.captured_on.localeCompare(b.captured_on));
  const inside = sorted.filter((r) => r.captured_on <= close);
  const pick = inside.at(-1) ?? sorted[0] ?? null;
  return { metrics: pick, complete: sorted.some((r) => r.captured_on >= close) };
}

export type BrandContext = {
  /** Workspace name, shown as the brand ("Sever Outdoor"). */
  brand: string;
  /** Today in the workspace's time zone (YYYY-MM-DD); the period ends with it. */
  today: string;
};

type Rate = { label: string; num: MetricKey | "interactions"; den: MetricKey };

/**
 * What each network is judged by ("Každou síť hodnotíme podle jejího cíle"): Instagram by saves,
 * Facebook and LinkedIn by clicks, TikTok by interactions per view.
 */
export const NETWORK_GOALS: Record<
  Network,
  {
    main: { label: string; short: string; key: MetricKey; chart: string };
    second: { label: string; key: MetricKey; chart: string };
    rate: Rate;
    extra: { label: string; key: MetricKey };
    next: string;
  }
> = {
  instagram: {
    main: { label: "Součet dosahů", short: "Dosah", key: "reach", chart: "Součet dosahů" },
    second: { label: "Uložení", key: "saves", chart: "Uložení" },
    rate: { label: "Míra uložení", num: "saves", den: "reach" },
    extra: { label: "Sdílení", key: "shares" },
    next: "V dalším Reelu otestovat výzvu k uložení.",
  },
  facebook: {
    main: { label: "Zobrazení", short: "Zobrazení", key: "impressions", chart: "Zobrazení" },
    second: { label: "Kliknutí na odkaz", key: "clicks", chart: "Kliknutí na odkaz" },
    rate: { label: "Míra prokliku", num: "clicks", den: "impressions" },
    extra: { label: "Sdílení", key: "shares" },
    next: "Ověřit, jestli odkaz v textu přivede víc návštěv.",
  },
  linkedin: {
    main: { label: "Zobrazení", short: "Zobrazení", key: "impressions", chart: "Zobrazení" },
    second: { label: "Kliknutí", key: "clicks", chart: "Kliknutí" },
    rate: { label: "Míra prokliku", num: "clicks", den: "impressions" },
    extra: { label: "Reakce", key: "likes" },
    next: "Navázat dalším příběhem z týmu a porovnat kliknutí.",
  },
  tiktok: {
    main: { label: "Přehrání", short: "Přehrání", key: "views", chart: "Přehrání" },
    second: { label: "Sdílení", key: "shares", chart: "Sdílení" },
    rate: { label: "Míra interakce", num: "interactions", den: "views" },
    extra: { label: "Komentáře", key: "comments" },
    next: "Zkusit kratší úvod a porovnat míru interakce.",
  },
};

function value(row: ResultRow, key: MetricKey | "interactions") {
  const m = row.metrics;
  if (!m) return 0;
  if (key === "interactions") return (m.likes ?? 0) + (m.comments ?? 0) + (m.shares ?? 0) + (m.saves ?? 0);
  // Some networks report only one of reach / impressions / views: fall back along that line.
  if (key === "reach") return m.reach ?? m.impressions ?? m.views ?? 0;
  if (key === "impressions") return m.impressions ?? m.views ?? m.reach ?? 0;
  if (key === "views") return m.views ?? m.impressions ?? 0;
  return m[key] ?? 0;
}

function sum(rows: ResultRow[], key: MetricKey | "interactions") {
  return rows.reduce((total, row) => total + value(row, key), 0);
}

function rateOf(rows: ResultRow[], rate: Rate): number | null {
  const den = sum(rows, rate.den);
  return den ? sum(rows, rate.num) / den : null;
}

function median(values: number[]) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const pct = (share: number | null, digits = 2) => (share === null ? "–" : formatPercent(share, digits));

/** The selected period (ending today) and the one of the same length before it. */
export function periodRange(today: string, period: ResultPeriod) {
  const days = Number(period);
  const from = addDaysKey(today, -(days - 1));
  return { from, to: today, prevFrom: addDaysKey(from, -days), prevTo: addDaysKey(from, -1), days };
}

const inRange = (row: ResultRow, from: string, to: string) => row.date >= from && row.date <= to;

/** Rows of one network split into the selected and the previous period. */
function split(rows: ResultRow[], network: Network, ctx: BrandContext, period: ResultPeriod) {
  const r = periodRange(ctx.today, period);
  const own = rows.filter((row) => row.network === network);
  const current = own.filter((row) => inRange(row, r.from, r.to));
  const previous = own.filter((row) => inRange(row, r.prevFrom, r.prevTo));
  return { r, current, previous, withData: current.filter((row) => row.metrics), prevWithData: previous.filter((row) => row.metrics) };
}

/** Bars by week (28 days) or by day (7 days), placed by the day of publishing. */
function chart(title: string, key: MetricKey, current: ResultRow[], previous: ResultRow[], r: ReturnType<typeof periodRange>): ResultChart {
  const size = r.days === 28 ? 7 : 1;
  const buckets: ChartBucket[] = [];
  for (let i = 0; i < r.days / size; i++) {
    const from = addDaysKey(r.from, i * size);
    const to = addDaysKey(from, size - 1);
    const prevFrom = addDaysKey(r.prevFrom, i * size);
    const prevTo = addDaysKey(prevFrom, size - 1);
    const cur = current.filter((row) => row.metrics && inRange(row, from, to));
    const prev = previous.filter((row) => row.metrics && inRange(row, prevFrom, prevTo));
    buckets.push({
      label: size === 1 ? dayLabel(from) : rangeLabel(from, to, false),
      current: cur.length ? sum(cur, key) : undefined,
      previous: prev.length ? sum(prev, key) : undefined,
    });
  }
  const top = Math.max(0, ...buckets.flatMap((b) => [b.current ?? 0, b.previous ?? 0]));
  const max = niceMax(top);
  const ticks = [0, 1, 2, 3, 4].map((i) => formatTick((max / 4) * i)) as ResultChart["ticks"];
  return { title: `${title} ${size === 1 ? "po dnech" : "po týdnech"}`, ticks, max, buckets };
}

function tiles(network: Network, current: ResultRow[], previous: ResultRow[]): MetricTile[] {
  const goal = NETWORK_GOALS[network];
  const rate = rateOf(current, goal.rate);
  return [
    { label: goal.main.label, value: formatCount(sum(current, goal.main.key)), delta: percentDelta(sum(current, goal.main.key), sum(previous, goal.main.key)), chart: "dosah" },
    { label: goal.second.label, value: formatCount(sum(current, goal.second.key)), delta: percentDelta(sum(current, goal.second.key), sum(previous, goal.second.key)), chart: "ulozeni" },
    { label: goal.rate.label, value: pct(rate), delta: pointDelta(rate, rateOf(previous, goal.rate)) },
    { label: goal.extra.label, value: formatCount(sum(current, goal.extra.key)), delta: percentDelta(sum(current, goal.extra.key), sum(previous, goal.extra.key)) },
  ];
}

/** Instagram ranks its Reels ("Vybrané Reels"); other networks, and Instagram without Reels, all posts. */
function rankedPool(network: Network, rows: ResultRow[]) {
  const withData = rows.filter((row) => row.metrics);
  if (network === "instagram") {
    const reels = withData.filter((row) => row.format === "reel");
    if (reels.length) return { rows: reels, reels: true };
  }
  return { rows: withData, reels: false };
}

function postRate(row: ResultRow, rate: Rate) {
  const den = value(row, rate.den);
  return den ? value(row, rate.num) / den : 0;
}

export function rankPosts(network: Network, rows: ResultRow[], limit = 3): RankedPost[] {
  const goal = NETWORK_GOALS[network];
  const pool = rankedPool(network, rows).rows;
  const ranked = [...pool].sort((a, b) => postRate(b, goal.rate) - postRate(a, goal.rate)).slice(0, limit);
  const best = ranked.length ? postRate(ranked[0], goal.rate) : 0;
  return ranked.map((row) => {
    const rate = postRate(row, goal.rate);
    return {
      id: row.publicationId,
      title: row.title || "Bez názvu",
      image: row.image,
      published: shortWhen(row.date, row.time),
      reach: formatCount(value(row, goal.main.key)),
      saves: formatCount(value(row, goal.second.key)),
      rate: formatPercent(rate, 1),
      share: best ? rate / best : 0,
      href: resultPostHref(row.publicationId),
    };
  });
}

/** Column names and heading of the ranked list for a network. */
export function rankLabels(network: Network, rows: ResultRow[]): RankLabels {
  const goal = NETWORK_GOALS[network];
  const reels = rankedPool(network, rows).reels;
  return {
    title: reels ? "Vybrané Reels" : "Vybrané příspěvky",
    compareTitle: reels ? "Porovnání Reels" : "Porovnání příspěvků",
    note: `Podle ${goal.rate.label.toLowerCase().replace("míra", "míry")} za prvních 72 hodin`,
    columns: [goal.main.short, goal.second.label, goal.rate.label],
    unit: reels ? "Reels" : "příspěvků",
  };
}

function tip(network: Network, current: ResultRow[], hasAccount: boolean): NetworkResults["tip"] {
  const goal = NETWORK_GOALS[network];
  if (!hasAccount) {
    return {
      title: `Připoj ${NETWORK_LABEL[network]}`,
      text: "Výsledky se začnou sbírat po připojení firemního profilu a vydání prvního příspěvku.",
      href: "/nastaveni/site",
      action: { label: "Připojit profil", href: "/nastaveni/site" },
    };
  }
  const pool = rankedPool(network, current).rows;
  if (!pool.length) {
    return {
      title: "Zatím bez výsledků",
      text: "První čísla uvidíš po vydání příspěvku. Úplné výsledky odečteme 72 hodin po vydání.",
      href: "/plan",
      action: { label: "Připravit příspěvek", href: "/prispevky/novy" },
    };
  }
  const ranked = [...pool].sort((a, b) => postRate(b, goal.rate) - postRate(a, goal.rate));
  const best = ranked[0];
  const bestRate = postRate(best, goal.rate);
  const others = ranked.slice(1).map((row) => postRate(row, goal.rate));
  if (!others.length) {
    return {
      title: best.title || "Bez názvu",
      text: `${goal.rate.label} ${formatPercent(bestRate, 1)}. Zatím jediný příspěvek s daty, srovnání přibude s dalšími.`,
      href: resultPostHref(best.publicationId),
    };
  }
  const diff = (bestRate - median(others)) * 100;
  return {
    title: best.title || "Bez názvu",
    text: `${goal.rate.label} ${formatPercent(bestRate, 1)} je o ${diff.toFixed(1).replace(".", ",")} procentního bodu nad mediánem ${others.length} srovnatelných ${others.length === 1 ? "příspěvku" : "příspěvků"}.`,
    href: resultPostHref(best.publicationId),
  };
}

/** "19 / Výsledky" of one network. */
export function buildNetworkResults(
  rows: ResultRow[],
  network: Network,
  period: ResultPeriod,
  ctx: BrandContext,
  hasAccount = true,
): NetworkResults {
  const goal = NETWORK_GOALS[network];
  const { r, current, previous, withData } = split(rows, network, ctx, period);
  const charts: Record<ChartMetric, ResultChart> = {
    dosah: chart(goal.main.chart, goal.main.key, current, previous, r),
    ulozeni: chart(goal.second.chart, goal.second.key, current, previous, r),
  };
  return {
    network,
    period,
    range: rangeLabel(r.from, r.to),
    coverage: `${outOf(withData.length, current.length)} ${postsOf(current.length)} s daty`,
    metrics: tiles(network, current, previous),
    charts,
    tip: tip(network, current, hasAccount),
    top: rankPosts(network, current),
    labels: rankLabels(network, current),
  };
}

/** "21 / Porovnání obsahu": the best three of the period. */
export function buildCompare(rows: ResultRow[], network: Network, period: ResultPeriod, ctx: BrandContext) {
  const { current } = split(rows, network, ctx, period);
  const posts = rankPosts(network, current);
  const labels = rankLabels(network, current);
  return {
    posts,
    labels,
    subtitle: `${ctx.brand}    /    ${NETWORK_LABEL[network]}    /    Prvních 72 hodin po vydání`,
    next: posts.length
      ? `${NETWORK_GOALS[network].next} Výsledek porovnej opět po 72 hodinách.`
      : "Po vydání prvních příspěvků tu porovnáš, který zaujal nejvíc.",
  };
}

/** "23 / Report pro vedení" and "29 / Týdenní report". */
export function buildReport(rows: ResultRow[], network: Network, period: ResultPeriod, ctx: BrandContext): NetworkReport {
  const goal = NETWORK_GOALS[network];
  const { r, current, previous, withData } = split(rows, network, ctx, period);
  const metrics = tiles(network, current, previous);
  const rate = rateOf(current, goal.rate);
  const prevRate = rateOf(previous, goal.rate);
  const label = NETWORK_LABEL[network];
  const ranked = rankPosts(network, current, 7);
  const best = ranked[0];
  const bestRow = best ? current.find((row) => row.publicationId === best.id) : undefined;
  const others = ranked.slice(1).map((post) => {
    const row = current.find((x) => x.publicationId === post.id)!;
    return postRate(row, goal.rate);
  });

  let headline = "Za toto období zatím nejsou data.";
  let summary = `Report se naplní po vydání prvních příspěvků na síti ${label}. Úplná čísla odečítáme 72 hodin po vydání.`;
  if (withData.length) {
    headline =
      rate !== null && prevRate !== null
        ? `${goal.rate.label} ${rate >= prevRate ? "vzrostla" : "klesla"} na ${pct(rate)}.`
        : `${goal.rate.label} za ${period} dní je ${pct(rate)}.`;
    summary = `${goal.main.label}: ${metrics[0].value} (${metrics[0].delta.text}). ${goal.second.label}: ${metrics[1].value} (${metrics[1].delta.text}).${
      best ? ` Nejlépe si vedl příspěvek ${best.title}.` : ""
    }`;
  }
  const advice = {
    title: "Co otestovat dál",
    finding:
      best && bestRow
        ? others.length
          ? `U příspěvku ${best.title} byla ${goal.rate.label.toLowerCase()} ${best.rate}. Medián ${others.length} dalších ${others.length === 1 ? "příspěvku" : "příspěvků"} je ${formatPercent(median(others), 1)}.`
          : `U příspěvku ${best.title} byla ${goal.rate.label.toLowerCase()} ${best.rate}. Pro srovnání zatím chybí další příspěvky.`
        : "Zatím není s čím srovnávat.",
    plan: best ? `${goal.next} Výsledek znovu odečteme za 72 hodin.` : "Naplánuj první příspěvky. Výsledky odečteme 72 hodin po vydání.",
  };
  return {
    period,
    subtitle: `Náhled    /    ${label}    /    ${rangeLabel(r.from, r.to)}`,
    eyebrow: `${ctx.brand.toUpperCase()}    /    ${label.toUpperCase()}    /    ${period} DNÍ`,
    headline,
    summary,
    image: bestRow?.image ?? "",
    metrics,
    chart: { ...chart(goal.second.chart, goal.second.key, current, previous, r), title: goal.second.chart },
    advice,
    footer: `${outOf(withData.length, current.length)} ${postsOf(current.length)}   /   Srovnání ${withPrep(r.prevFrom)} ${rangeLabel(r.prevFrom, r.prevTo)}   /   Prvních 72 hodin po vydání`,
  };
}

/** "se 17. 10." (sedmnáctým) but "s 28. 11." (dvacátým osmým). */
function withPrep(key: string) {
  return [7, 17].includes(Number(key.slice(8, 10))) ? "se" : "s";
}

/** "44 / Přehled sítí" and "46 / Souhrn značky": every connected network by its own goal. */
export function buildBrandResults(rows: ResultRow[], networks: Network[], period: ResultPeriod, ctx: BrandContext): BrandResults {
  const r = periodRange(ctx.today, period);
  let total = 0;
  let complete = 0;
  const parts = networks.map((network) => {
    const goal = NETWORK_GOALS[network];
    const s = split(rows, network, ctx, period);
    total += s.current.length;
    complete += s.withData.length;
    const rate = rateOf(s.current, goal.rate);
    const row: BrandNetworkRow = {
      network,
      main: { label: goal.main.label, value: formatCount(sum(s.current, goal.main.key)) },
      delta: percentDelta(sum(s.current, goal.main.key), sum(s.previous, goal.main.key)),
      success: { label: goal.rate.label, value: pct(rate) },
      complete: outOf(s.withData.length, s.current.length),
      next: s.current.length ? goal.next : "Naplánovat první příspěvek.",
      href: withPeriod(RESULTS, period, { sit: network }),
    };
    return { row, posts: s.current.length };
  });
  const rows_ = parts.map((p) => p.row);

  const moving = rows_.filter((row) => row.delta.trend !== "none");
  const up = moving.filter((row) => row.delta.trend === "up").sort((a, b) => parseFloat(b.delta.text.slice(1).replace(",", ".")) - parseFloat(a.delta.text.slice(1).replace(",", ".")));
  const down = moving.filter((row) => row.delta.trend === "down");
  let headline = total ? "Výsledky za vybrané období." : "Zatím nejsou žádné výsledky.";
  if (up[0] && down[0]) headline = `${NETWORK_LABEL[up[0].network]}: ${up[0].main.label.toLowerCase()} ${up[0].delta.text}. ${NETWORK_LABEL[down[0].network]}: ${down[0].delta.text}.`;
  else if (up[0]) headline = `${NETWORK_LABEL[up[0].network]}: ${up[0].main.label.toLowerCase()} ${up[0].delta.text}.`;
  else if (down[0]) headline = `${NETWORK_LABEL[down[0].network]}: ${down[0].main.label.toLowerCase()} ${down[0].delta.text}.`;
  const text = !networks.length
    ? "Připoj firemní profily v nastavení sítí. Výsledky se začnou sbírat po prvním vydání."
    : total
      ? `Za ${period} dní ${total === 1 ? "vyšel" : total <= 4 ? "vyšly" : "vyšlo"} ${total} ${postsWord(total)}, ${outOf(complete, total)} má úplná data.`
      : "Na připojených sítích zatím nevyšel žádný příspěvek.";

  return {
    period,
    range: rangeLabel(r.from, r.to),
    networks: networksLabel(networks.length),
    coverage: `${outOf(complete, total)} ${postsOf(total)} má úplná data.`,
    rows: rows_,
    summary: {
      headline,
      text,
      footer: `${outOf(complete, total)} ${postsOf(total)}    /    Srovnání ${withPrep(r.prevFrom)} ${rangeLabel(r.prevFrom, r.prevTo)}    /    Prvních 72 hodin po vydání`,
    },
  };
}

/** The post's own result ("22 / Ráno na hřebeni") against the other posts of its kind. */
export function buildPostResult(row: ResultRow, peers: ResultRow[], ctx: BrandContext, now: Date): PostResult {
  const goal = NETWORK_GOALS[row.network];
  const rate = postRate(row, goal.rate);
  const similar = peers.filter((p) => p.publicationId !== row.publicationId && p.network === row.network && p.metrics && p.format === row.format);
  const med = median(similar.map((p) => postRate(p, goal.rate)));
  const top = Math.max(rate, med) || 1;
  const kind = row.format === "reel" ? "Reels" : "příspěvků";
  const format = row.format === "reel" ? "Reel" : row.format === "carousel" ? "karusel" : row.format === "video" ? "video" : "příspěvek";
  const hours = (now.getTime() - Date.parse(row.publishedAt)) / 3_600_000;
  const rows: PostResult["benchmark"]["rows"] = [
    { label: row.format === "reel" ? "Tento Reel" : "Tento příspěvek", value: formatPercent(rate, 1), share: rate / top },
  ];
  if (similar.length) rows.push({ label: `Medián ${similar.length} ${kind}`, value: formatPercent(med, 1), share: med / top, median: true });
  const diff = (rate - med) * 100;
  return {
    id: row.publicationId,
    title: row.title || "Bez názvu",
    subtitle: `${ctx.brand}    /    ${NETWORK_LABEL[row.network]} ${format}    /    ${longWhen(row.date, row.time)}`,
    preview: {
      profile: { name: row.account.handle ?? row.account.name, detail: row.account.name },
      text: row.caption,
      image: row.image,
    },
    complete: row.complete,
    metrics: [
      { label: goal.main.short, value: row.metrics ? formatCount(value(row, goal.main.key)) : "–" },
      { label: goal.second.label, value: row.metrics ? formatCount(value(row, goal.second.key)) : "–" },
      { label: goal.rate.label, value: row.metrics ? formatPercent(rate, 1) : "–" },
    ],
    benchmark: {
      title: `${goal.rate.label} oproti podobným ${row.format === "reel" ? "Reels" : "příspěvkům"}`,
      rows,
      note: !row.metrics
        ? hours < 72
          ? "Čísla se objeví při prvním odečtu, nejpozději do hodiny."
          : "Síť zatím čísla nevrátila."
        : similar.length
          ? `Rozdíl oproti mediánu je ${Math.abs(diff).toFixed(1).replace(".", ",")} procentního bodu${diff < 0 ? " pod ním" : ""}.`
          : "Srovnání přibude s dalšími příspěvky stejného formátu.",
    },
    next: {
      title: "Co otestovat dál",
      text: `${goal.next} Samotné srovnání neukazuje, jestli za rozdílem stál text, téma nebo čas vydání.`,
      link: "Připravit další příspěvek",
      href: "/prispevky/novy",
    },
  };
}

/** Results strip under the plan filtered to one network ("03", "50"–"52"). */
export function buildPlanSummary(rows: ResultRow[], network: Network, ctx: BrandContext): PlanResultsSummary | null {
  const goal = NETWORK_GOALS[network];
  const { r, current } = split(rows, network, ctx, "28");
  if (network === "instagram") {
    const pool = rankedPool(network, current);
    if (pool.reels) {
      const reels = rows.filter((row) => row.network === "instagram" && row.format === "reel" && row.metrics).sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
      const best = [...pool.rows].sort((a, b) => postRate(b, goal.rate) - postRate(a, goal.rate))[0];
      const last = reels.slice(-7).filter((row) => row.publicationId !== best.publicationId).slice(-6);
      return {
        kind: "top",
        network,
        eyebrow: "NEJUKLÁDANĚJŠÍ REEL",
        title: best.title || "Bez názvu",
        subtitle: "Instagram   /   prvních 72 hodin",
        image: best.image,
        metrics: [
          { label: "Dosah", value: formatCount(value(best, "reach")) },
          { label: "Uložení", value: formatCount(value(best, "saves")) },
          { label: "Míra uložení", value: formatPercent(postRate(best, goal.rate), 1) },
        ],
        bars: [...last, best].map((row) => Math.max(1, Math.round(postRate(row, goal.rate) * 1000))),
        href: resultPostHref(best.publicationId),
      };
    }
  }
  return {
    kind: "overview",
    network,
    subtitle: `Přehled za 28 dní   /   ${rangeLabel(r.from, r.to)}`,
    metrics: [
      { label: goal.main.label, value: formatCount(sum(current, goal.main.key)) },
      { label: goal.rate.label, value: pct(rateOf(current, goal.rate)) },
    ],
    href: BRAND_RESULTS,
  };
}
