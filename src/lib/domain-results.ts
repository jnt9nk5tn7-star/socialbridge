import type { Network, PostFormat, PostState } from "./domain";

/**
 * Shapes of the "Výsledky" screens (19–24, 28–47 in the prototype). Values arrive formatted
 * for Czech ("289 640", "3,34 %"), as the connectors' metrics are mapped and rounded on the
 * server; the bar charts and progress bars also get the raw numbers they are drawn from.
 */

/** "Délka období": the last 7 or 28 days, compared with the period of the same length before. */
export const RESULT_PERIODS = ["28", "7"] as const;
export type ResultPeriod = (typeof RESULT_PERIODS)[number];

/** Metrics a network's overview can chart ("Součet dosahů", "Uložení"). */
export const CHART_METRICS = ["dosah", "ulozeni"] as const;
export type ChartMetric = (typeof CHART_METRICS)[number];

/** A change against the previous period: "+18,5 %" rising, "−0,06 p. b." falling; "–" with nothing to compare. */
export type Delta = { text: string; trend: "up" | "down" | "none" };

/** One of the four cards under the title ("Součet dosahů 289 640 +18,5 %"). */
export type MetricTile = {
  label: string;
  value: string;
  delta: Delta;
  /** A chartable metric switches the chart; the others open "Jak číst výsledky". */
  chart?: ChartMetric;
};

/** One group of bars: the selected period and the one before it. Missing days have no bar. */
export type ChartBucket = { label: string; current?: number; previous?: number };

/** "Součet dosahů po týdnech": grouped bars on a fixed scale with four steps. */
export type ResultChart = {
  title: string;
  /** Labels of the five gridlines from 0 up ("0", "25 tis.", …, "100 tis."). */
  ticks: [string, string, string, string, string];
  max: number;
  buckets: ChartBucket[];
};

/** A row of "Vybrané Reels" and a card of "Porovnání Reels". */
export type RankedPost = {
  id: string;
  title: string;
  image: string;
  /** "10. 12. v 7:30" */
  published: string;
  reach: string;
  saves: string;
  rate: string;
  /** Share of the best rate in the list, 0–1, for the bar. */
  share: number;
  href: string;
};

/** "TIP DO PLÁNU" */
export type ResultTip = { title: string; text: string; href: string; action?: { label: string; href: string } };

/** "19 / Výsledky" for one network and period. */
export type NetworkResults = {
  network: Network;
  period: ResultPeriod;
  /** "14. 11. – 11. 12. 2026" */
  range: string;
  /** "18 z 19 příspěvků s daty" */
  coverage: string;
  metrics: MetricTile[];
  charts: Record<ChartMetric, ResultChart>;
  tip: ResultTip;
  /** "Vybrané Reels", best save rate first. */
  top: RankedPost[];
  /** Heading and columns of the ranked list for networks other than Instagram (Reels by default). */
  labels?: RankLabels;
};

/** "Vybrané Reels" / "Dosah, Uložení, Míra uložení" on Instagram; other networks rank by their own goal. */
export type RankLabels = {
  title: string;
  compareTitle: string;
  note: string;
  columns: [string, string, string];
  unit: string;
};

/** "22 / Ráno na hřebeni": a post's first 72 hours against similar posts. */
export type PostResult = {
  id: string;
  title: string;
  /** "Sever Outdoor    /    Instagram Reel    /    10. prosince 2026 v 7:30" */
  subtitle: string;
  preview: { profile: { name: string; detail: string }; text: string; image: string; duration?: string };
  /** "Data kompletní" once all 72 hours are in. */
  complete: boolean;
  metrics: { label: string; value: string }[];
  /** "Míra uložení oproti podobným Reels": this post and the median, with shares of the bar. */
  benchmark: {
    title: string;
    rows: { label: string; value: string; share: number; median?: boolean }[];
    note: string;
  };
  /** "DALŠÍ TEST" */
  next: { title: string; text: string; link: string; href: string };
};

/** "23 / Report pro vedení" and "29 / Týdenní report": a one-page summary of a network. */
export type NetworkReport = {
  period: ResultPeriod;
  /** "Náhled    /    Instagram    /    14. 11. – 11. 12. 2026" */
  subtitle: string;
  /** "SEVER OUTDOOR    /    INSTAGRAM    /    28 DNÍ" */
  eyebrow: string;
  headline: string;
  summary: string;
  image: string;
  metrics: MetricTile[];
  chart: ResultChart;
  advice: { title: string; finding: string; plan: string };
  /** "18 z 19 příspěvků   /   Srovnání se 17. 10. – 13. 11.   /   …" */
  footer: string;
};

/** What the left card of a post detail shows: a photo, or a typographic tile (Figma "Médium / 19"). */
export type PostMedia = { image: string } | { tile: { lines: [string, string]; tone: "espresso" | "apricot" } };

/**
 * Right card of a post detail (screens 30–40): results of a published post, or the release
 * details of one that is still waiting.
 */
export type PostRecordPanel =
  | {
      kind: "performance";
      window: "live" | "72h" | "missing";
      metrics: { label: string; value: string }[];
      /** "15. 12. ve 12:00": when the running numbers were read (the prototype's fixed time by default). */
      asOf?: string;
    }
  | { kind: "release"; mode: "ready" | "pending" | "missing_access" | "draft"; approval: string };

/** A post opened from the plan or from the results ("30 / Východ nad ledovcem" … "40 / První cesta na stěnu"). */
export type PostRecord = {
  slug: string;
  title: string;
  network: Network;
  format: PostFormat;
  state: PostState;
  /** YYYY-MM-DD and HH:MM in Europe/Prague, as PlannedPost. */
  date: string;
  time: string;
  media: PostMedia;
  caption: string;
  campaign: string;
  author: string;
  /** Profile name shown with the network ("Sever Outdoor" in the prototype). */
  brand?: string;
  panel: PostRecordPanel;
};

/** One network in "44 / Přehled sítí" and "46 / Souhrn značky": each judged by its own goal. */
export type BrandNetworkRow = {
  network: Network;
  main: { label: string; value: string };
  delta: Delta;
  success: { label: string; value: string };
  complete: string;
  next: string;
  /** Only networks with their own results screen link to it (the pilot has Instagram). */
  href?: string;
};

export type BrandResults = {
  period: ResultPeriod;
  range: string;
  networks: string;
  coverage: string;
  rows: BrandNetworkRow[];
  summary: { headline: string; text: string; footer: string };
};

/**
 * Results strip under the week plan of one network ("03 / Plán Instagramu", "50"–"52"):
 * the best Reel of the pilot network, or the network's 28-day overview.
 */
export type PlanResultsSummary =
  | {
      kind: "top";
      network: Network;
      eyebrow: string;
      title: string;
      subtitle: string;
      image: string;
      metrics: { label: string; value: string }[];
      /** Bar heights of the last seven Reels' save rates, oldest first; the last is this one. */
      bars: number[];
      href: string;
    }
  | {
      kind: "overview";
      network: Network;
      subtitle: string;
      metrics: { label: string; value: string }[];
      href: string;
    };
