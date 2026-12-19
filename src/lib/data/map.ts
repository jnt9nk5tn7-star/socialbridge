import type { PostState } from "@/lib/domain";
import type { CampaignRow, PostFormatValue, PostRow, PostVariantRow } from "@/lib/supabase/database.types";
import { zonedParts } from "./time";
import type { MonthTheme, PlannedPost, PostFormat } from "./types";

/** The plan shows four formats; stories count as photos, text, link and document posts too. */
export function planFormat(format: PostFormatValue): PostFormat {
  return format === "carousel" || format === "reel" || format === "video" ? format : "photo";
}

/**
 * One plan card per variant. Posts without a date are not in the plan. Inside [from, to] by local date.
 */
export function toPlannedPosts(
  rows: (Pick<PostRow, "title" | "state" | "scheduled_at" | "published_at"> & {
    post_variants: Pick<PostVariantRow, "id" | "network" | "format">[];
    thumbnail: string | null;
  })[],
  timeZone: string,
  range?: { from: string; to: string },
): PlannedPost[] {
  const out: PlannedPost[] = [];
  for (const row of rows) {
    const when = row.published_at ?? row.scheduled_at;
    if (!when) continue;
    const { date, time } = zonedParts(when, timeZone);
    if (range && (date < range.from || date > range.to)) continue;
    for (const v of row.post_variants) {
      out.push({
        id: v.id,
        title: row.title,
        network: v.network,
        date,
        time,
        state: row.state as PostState,
        format: planFormat(v.format),
        image: row.thumbnail ?? "",
      });
    }
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.network.localeCompare(b.network));
}

/** One theme per month of the year: the campaign running on the 15th, else the first one that touches the month. */
export function toMonthThemes(
  campaigns: (Pick<CampaignRow, "name" | "starts_on" | "ends_on"> & { cover: string | null })[],
  year: number,
): MonthTheme[] {
  const themes: MonthTheme[] = [];
  for (let month = 0; month < 12; month++) {
    const first = `${year}-${String(month + 1).padStart(2, "0")}-01`;
    const mid = `${year}-${String(month + 1).padStart(2, "0")}-15`;
    const last = new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
    const touches = campaigns.filter((c) => (c.starts_on ?? "0000") <= last && (c.ends_on ?? "9999") >= first);
    const pick = touches.find((c) => (c.starts_on ?? "0000") <= mid && (c.ends_on ?? "9999") >= mid) ?? touches[0];
    if (pick) themes.push({ year, month, title: pick.name, image: pick.cover ?? "" });
  }
  return themes;
}
