import { describe, expect, it } from "vitest";
import { toMonthThemes, toPlannedPosts } from "./map";
import { utcRangeForLocalDays, zonedInstant, zonedParts } from "./time";

describe("plan mapping", () => {
  it("one card per variant, in Prague time, sorted", () => {
    const posts = toPlannedPosts(
      [
        {
          title: "Noc pod hvězdami",
          state: "scheduled",
          scheduled_at: "2027-01-10T08:30:00Z",
          published_at: null,
          thumbnail: "https://img/1.jpg",
          post_variants: [
            { id: "v-li", network: "linkedin", format: "text" },
            { id: "v-ig", network: "instagram", format: "reel" },
          ],
        },
        { title: "Bez data", state: "draft", scheduled_at: null, published_at: null, thumbnail: null, post_variants: [{ id: "x", network: "facebook", format: "photo" }] },
      ],
      "Europe/Prague",
    );
    expect(posts).toEqual([
      { id: "v-ig", title: "Noc pod hvězdami", network: "instagram", date: "2027-01-10", time: "09:30", state: "scheduled", format: "reel", image: "https://img/1.jpg" },
      { id: "v-li", title: "Noc pod hvězdami", network: "linkedin", date: "2027-01-10", time: "09:30", state: "scheduled", format: "photo", image: "https://img/1.jpg" },
    ]);
  });

  it("filters by local date at the edges of the day", () => {
    const rows = [{ title: "Půlnoc", state: "scheduled" as const, scheduled_at: "2026-12-31T23:30:00Z", published_at: null, thumbnail: null, post_variants: [{ id: "a", network: "facebook" as const, format: "photo" as const }] }];
    expect(toPlannedPosts(rows, "Europe/Prague", { from: "2027-01-01", to: "2027-01-31" })).toHaveLength(1);
    expect(toPlannedPosts(rows, "Europe/Prague", { from: "2026-12-01", to: "2026-12-31" })).toHaveLength(0);
  });

  it("month themes come from campaigns", () => {
    const themes = toMonthThemes(
      [
        { name: "Zimní výpravy", starts_on: "2026-12-01", ends_on: "2027-02-28", cover: "https://img/zima.jpg" },
        { name: "Jaro", starts_on: "2027-03-01", ends_on: null, cover: null },
      ],
      2027,
    );
    expect(themes.slice(0, 3).map((t) => [t.month, t.title])).toEqual([
      [0, "Zimní výpravy"],
      [1, "Zimní výpravy"],
      [2, "Jaro"],
    ]);
    expect(themes).toHaveLength(12);
  });
});

describe("time zones", () => {
  it("round-trips local time across summer time", () => {
    expect(zonedInstant("2027-07-01", "09:00", "Europe/Prague").toISOString()).toBe("2027-07-01T07:00:00.000Z");
    expect(zonedInstant("2027-01-15", "09:00", "Europe/Prague").toISOString()).toBe("2027-01-15T08:00:00.000Z");
    expect(zonedParts("2027-03-28T01:30:00Z", "Europe/Prague")).toEqual({ date: "2027-03-28", time: "03:30" });
  });

  it("the database range is wide enough", () => {
    expect(utcRangeForLocalDays("2027-01-01", "2027-01-31")).toEqual({ gte: "2026-12-31T00:00:00.000Z", lt: "2027-02-02T00:00:00.000Z" });
  });
});
