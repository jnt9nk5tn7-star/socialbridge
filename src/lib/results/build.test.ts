import { describe, expect, it } from "vitest";
import { buildBrandResults, buildCompare, buildNetworkResults, buildPlanSummary, buildPostResult, buildReport, firstWindow, type ResultRow } from "./build";
import { formatCount, niceMax, outOf, percentDelta, pointDelta, rangeLabel } from "./format";

const ctx = { brand: "Sever Outdoor", today: "2026-12-11" };

function row(id: string, date: string, metrics: Partial<ResultRow["metrics"] & object> | null, extra: Partial<ResultRow> = {}): ResultRow {
  return {
    publicationId: id,
    postId: `p-${id}`,
    variantId: `v-${id}`,
    title: `Příspěvek ${id}`,
    network: "instagram",
    format: "reel",
    date,
    time: "07:30",
    publishedAt: `${date}T06:30:00Z`,
    image: "",
    caption: "",
    account: { name: "Sever Outdoor", handle: "sever.outdoor" },
    metrics: metrics
      ? { impressions: null, reach: null, views: null, likes: null, comments: null, shares: null, saves: null, clicks: null, ...metrics }
      : null,
    complete: true,
    ...extra,
  };
}

describe("format", () => {
  it("writes Czech numbers, ranges and changes", () => {
    expect(formatCount(289640)).toBe("289 640");
    expect(rangeLabel("2026-11-14", "2026-12-11")).toBe("14. 11. – 11. 12. 2026");
    expect(rangeLabel("2026-12-05", "2026-12-11")).toBe("5.–11. 12. 2026");
    expect(percentDelta(118.5, 100)).toEqual({ text: "+18,5 %", trend: "up" });
    expect(percentDelta(5, 0)).toEqual({ text: "–", trend: "none" });
    expect(pointDelta(0.0334, 0.034)).toEqual({ text: "−0,06 p. b.", trend: "down" });
    expect(outOf(18, 19)).toBe("18 z 19");
    expect(outOf(4, 4)).toBe("4 ze 4");
    expect(outOf(12, 12)).toBe("12 z 12");
    expect(niceMax(94_280)).toBe(100_000);
    expect(niceMax(3670)).toBe(4000);
  });
});

describe("network results", () => {
  const rows = [
    row("a", "2026-12-10", { reach: 32480, saves: 1624, shares: 300 }),
    row("b", "2026-12-07", { reach: 26200, saves: 1048, shares: 200 }),
    row("c", "2026-12-09", { reach: 21600, saves: 648, shares: 100 }),
    row("d", "2026-12-01", null),
    row("old", "2026-11-01", { reach: 20000, saves: 500, shares: 100 }),
  ];

  it("sums the period, compares it with the one before and ranks the Reels", () => {
    const r = buildNetworkResults(rows, "instagram", "28", ctx);
    expect(r.range).toBe("14. 11. – 11. 12. 2026");
    expect(r.coverage).toBe("3 ze 4 příspěvků s daty");
    expect(r.metrics[0]).toMatchObject({ label: "Součet dosahů", value: "80 280", delta: { text: "+301,4 %", trend: "up" } });
    expect(r.metrics[2].label).toBe("Míra uložení");
    expect(r.top.map((p) => p.title)).toEqual(["Příspěvek a", "Příspěvek b", "Příspěvek c"]);
    expect(r.top[0]).toMatchObject({ rate: "5,0 %", share: 1, href: "/vysledky/prispevek/a" });
    expect(r.charts.dosah.buckets).toHaveLength(4);
    expect(r.charts.dosah.buckets[3]).toMatchObject({ label: "5.–11. 12.", current: 80280 });
    expect(r.charts.dosah.ticks).toEqual(["0", "25 tis.", "50 tis.", "75 tis.", "100 tis."]);
    expect(r.tip.title).toBe("Příspěvek a");
  });

  it("shows an empty, honest screen for a new workspace", () => {
    const r = buildNetworkResults([], "instagram", "7", ctx, false);
    expect(r.coverage).toBe("0 z 0 příspěvků s daty");
    expect(r.metrics.map((m) => m.value)).toEqual(["0", "0", "–", "0"]);
    expect(r.metrics[0].delta.trend).toBe("none");
    expect(r.top).toEqual([]);
    expect(r.tip.action?.href).toBe("/nastaveni/site");
    expect(r.charts.dosah.buckets).toHaveLength(7);
  });

  it("judges other networks by their own goal", () => {
    const fb = [row("f", "2026-12-10", { impressions: 1000, clicks: 30 }, { network: "facebook", format: "photo" })];
    const r = buildNetworkResults(fb, "facebook", "28", ctx);
    expect(r.metrics.map((m) => m.label)).toEqual(["Zobrazení", "Kliknutí na odkaz", "Míra prokliku", "Sdílení"]);
    expect(r.metrics[2].value).toBe("3,00 %");
    expect(r.labels?.title).toBe("Vybrané příspěvky");
  });

  it("builds the report, the comparison, the brand overview and the plan strip", () => {
    const report = buildReport(rows, "instagram", "28", ctx);
    expect(report.eyebrow).toBe("SEVER OUTDOOR    /    INSTAGRAM    /    28 DNÍ");
    expect(report.headline).toMatch(/^Míra uložení (vzrostla|klesla) na /);
    expect(buildCompare(rows, "instagram", "28", ctx).posts).toHaveLength(3);
    const brand = buildBrandResults(rows, ["instagram", "linkedin"], "28", ctx);
    expect(brand.networks).toBe("2 sítě");
    expect(brand.rows[1]).toMatchObject({ network: "linkedin", complete: "0 z 0", href: "/vysledky?sit=linkedin" });
    const strip = buildPlanSummary(rows, "instagram", ctx);
    expect(strip).toMatchObject({ kind: "top", title: "Příspěvek a" });
    expect(buildPlanSummary(rows, "tiktok", ctx)).toMatchObject({ kind: "overview" });
    expect(buildBrandResults([], [], "7", ctx).summary.headline).toBe("Zatím nejsou žádné výsledky.");
  });

  it("compares one post with the median of similar ones", () => {
    const result = buildPostResult(rows[0], rows, ctx, new Date("2026-12-14T12:00:00Z"));
    expect(result.subtitle).toBe("Sever Outdoor    /    Instagram Reel    /    10. prosince 2026 v 7:30");
    expect(result.benchmark.rows[1]).toMatchObject({ label: "Medián 3 Reels", median: true });
  });
});

describe("first 72 hours", () => {
  it("takes the snapshot that closes the window", () => {
    const snaps = ["2026-12-10", "2026-12-11", "2026-12-13", "2026-12-15"].map((captured_on) => ({ captured_on }));
    expect(firstWindow("2026-12-10T06:30:00Z", snaps)).toEqual({ metrics: { captured_on: "2026-12-13" }, complete: true });
    expect(firstWindow("2026-12-10T06:30:00Z", snaps.slice(0, 2))).toEqual({ metrics: { captured_on: "2026-12-11" }, complete: false });
    expect(firstWindow("2026-12-10T06:30:00Z", [])).toEqual({ metrics: null, complete: false });
  });
});
