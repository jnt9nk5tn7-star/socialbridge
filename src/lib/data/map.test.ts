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

  it("each card follows its own network's publication", () => {
    const base = {
      title: "Ranní káva",
      scheduled_at: "2026-12-21T14:14:00Z",
      thumbnail: null,
      post_variants: [
        { id: "v-ig", network: "instagram" as const, format: "photo" as const },
        { id: "v-li", network: "linkedin" as const, format: "photo" as const, scheduled_at: "2026-12-21T14:30:00Z" },
      ],
    };
    // Instagram went out (a minute late), LinkedIn still waits.
    const partly = toPlannedPosts(
      [{ ...base, state: "scheduled", published_at: null, publications: [
        { variant_id: "v-ig", status: "published", published_at: "2026-12-21T14:15:10Z" },
        { variant_id: "v-li", status: "queued", published_at: null },
      ] }],
      "Europe/Prague",
    );
    expect(partly.map((p) => [p.network, p.time, p.state])).toEqual([
      ["instagram", "15:15", "published"],
      ["linkedin", "15:30", "scheduled"],
    ]);
    // Both out: each keeps its own time, not the post's last one.
    const all = toPlannedPosts(
      [{ ...base, state: "published", published_at: "2026-12-21T14:30:00Z", publications: [
        { variant_id: "v-ig", status: "published", published_at: "2026-12-21T14:14:00Z" },
        { variant_id: "v-li", status: "published", published_at: "2026-12-21T14:30:00Z" },
      ] }],
      "Europe/Prague",
    );
    expect(all.map((p) => [p.network, p.time, p.state])).toEqual([
      ["instagram", "15:14", "published"],
      ["linkedin", "15:30", "published"],
    ]);
  });

  it("a refused network shows Nevyšlo; a new attempt after it wins", () => {
    const row = {
      title: "Odmítnutý",
      state: "scheduled" as const,
      scheduled_at: "2026-12-21T14:24:00Z",
      published_at: null,
      thumbnail: null,
      post_variants: [
        { id: "v-ig", network: "instagram" as const, format: "photo" as const },
        { id: "v-li", network: "linkedin" as const, format: "photo" as const },
      ],
      publications: [
        { variant_id: "v-ig", status: "failed" as const, published_at: null },
        { variant_id: "v-li", status: "failed" as const, published_at: null },
        { variant_id: "v-li", status: "queued" as const, published_at: null },
      ],
    };
    expect(toPlannedPosts([row], "Europe/Prague").map((p) => [p.network, p.state])).toEqual([
      ["instagram", "failed"],
      ["linkedin", "scheduled"],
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

describe("editor mapping", () => {
  it("builds the PostDraft the editor shows", async () => {
    const { toPostDraft } = await import("./map");
    const reel = { file_name: "sever-noc-reel.mp4", mime_type: "video/mp4", width: 1080, height: 1920, size_bytes: 9_000_000, duration_ms: 18_000, kind: "video", url: "https://v" };
    const photo = { file_name: "noc.jpg", mime_type: "image/jpeg", width: 1080, height: 1350, size_bytes: 400_000, duration_ms: null, kind: "image", url: "https://p" };
    const draft = toPostDraft({
      post: { id: "p1", title: "Noc pod hvězdami", brief: "Námět", scheduled_at: "2027-01-10T08:00:00Z" },
      timeZone: "Europe/Prague",
      brand: "Sever Outdoor",
      campaign: "Zimní výpravy",
      author: { full_name: "Klára Veselá", full_name_genitive: "Kláry Veselé" },
      approver: { full_name: "Jakub Čech" },
      sharedMedia: [photo],
      variants: [
        { network: "instagram", format: "reel", ratio: null, scheduled_at: "2027-01-10T17:30:00Z", caption: "Text", text_options: [{ id: "q", title: "Otázka", text: "?", action: "Použít otázku" }], media: [reel], account: { name: "Sever Outdoor", handle: "@sever.outdoor" } },
        { network: "linkedin", format: "text", ratio: null, scheduled_at: null, caption: "Li", text_options: [], media: [], account: { name: "Sever Outdoor s.r.o.", handle: null } },
      ],
    });
    expect(draft).toMatchObject({
      date: "2027-01-10",
      authorGenitive: "Kláry Veselé",
      approver: "Jakub Čech",
      media: { kind: "photo", src: "https://p" },
      profile: { instagram: { name: "sever.outdoor", detail: "Sever Outdoor" }, linkedin: { name: "Sever Outdoor s.r.o.", detail: "Sever Outdoor s.r.o." } },
    });
    expect(draft.variants[0]).toEqual({
      network: "instagram",
      format: "reel",
      ratio: "9∶16",
      time: "18:30",
      text: "Text",
      textOptions: [{ id: "q", title: "Otázka", text: "?", action: "Použít otázku" }],
      file: { name: "sever-noc-reel.mp4", size: "1 080 × 1 920 px", type: "MP4" },
      duration: "0:18",
    });
    expect(draft.variants[1]).toMatchObject({ time: "09:00", ratio: "4∶5", file: { name: "noc.jpg", type: "JPG" } });
  });
});

describe("people", () => {
  it("members and the feed's Czech sentences", async () => {
    const { toMember, activityText, formatName } = await import("./people");
    const klara = toMember(
      { id: "k", full_name: "Klára Veselá", full_name_genitive: "Kláry Veselé", feminine: null, avatar_tone: "lilac", name_forms: { firstNameGenitive: "Kláry", firstNameDative: "Kláře", nameAccusative: "Kláru Veselou" } },
      "Vedoucí marketingu",
    );
    expect(klara).toEqual({ name: "Klára Veselá", initials: "KV", role: "Vedoucí marketingu", feminine: true, tone: "lilac", firstName: "Klára", firstNameGenitive: "Kláry", firstNameDative: "Kláře", nameAccusative: "Kláru Veselou" });
    const jakub = toMember({ id: "j", full_name: "Jakub Čech", full_name_genitive: null, feminine: false, avatar_tone: null, name_forms: {} });
    expect(activityText("submitted", klara)).toBe("Klára poslala ke schválení");
    expect(activityText("approved", jakub)).toBe("Jakub schválil příspěvek");
    expect(formatName("instagram", "story")).toBe("Instagram Stories");
  });
});
