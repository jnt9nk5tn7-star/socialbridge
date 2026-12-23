import type { PostState } from "@/lib/domain";
import type { CampaignRow, PostFormatValue, PostRow, PostVariantRow, PublicationStatus } from "@/lib/supabase/database.types";
import { zonedParts } from "./time";
import type { MonthTheme, PlannedPost, PostDraft, PostFormat, PostVariant, TextOption } from "./types";

/** The plan shows five formats; text, link and document posts count as photos. */
export function planFormat(format: PostFormatValue): PostFormat {
  return format === "carousel" || format === "reel" || format === "video" || format === "story" ? format : "photo";
}

/** What the plan needs of a variant's publication (publications.status / published_at). */
export type PlanPublication = { variant_id: string; status: PublicationStatus; published_at: string | null };

/**
 * One plan card per variant. Posts without a date are not in the plan. Inside [from, to] by local date.
 * Each card follows its own network: a variant that is already out shows "Vydáno" and the time it went
 * out, even while the post's other networks are still waiting.
 */
export function toPlannedPosts(
  rows: (Pick<PostRow, "title" | "state" | "scheduled_at" | "published_at"> & {
    post_variants: (Pick<PostVariantRow, "id" | "network" | "format"> & { scheduled_at?: string | null })[];
    publications?: PlanPublication[];
    thumbnail: string | null;
  })[],
  timeZone: string,
  range?: { from: string; to: string },
): PlannedPost[] {
  const out: PlannedPost[] = [];
  for (const row of rows) {
    for (const v of row.post_variants) {
      // A variant scheduled again after a failure has a new publication beside the failed one: the live one wins.
      const pubs = row.publications?.filter((p) => p.variant_id === v.id && p.status !== "canceled") ?? [];
      const pub = pubs.find((p) => p.status !== "failed") ?? pubs[0];
      const when = pub?.published_at ?? (pub ? null : row.published_at) ?? v.scheduled_at ?? row.scheduled_at;
      if (!when) continue;
      const { date, time } = zonedParts(when, timeZone);
      if (range && (date < range.from || date > range.to)) continue;
      out.push({
        id: v.id,
        title: row.title,
        network: v.network,
        date,
        time,
        state: variantState(row.state as PostState, pub?.status),
        format: planFormat(v.format),
        image: row.thumbnail ?? "",
      });
    }
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.network.localeCompare(b.network));
}

/** The state one network's card shows: its own publication first, else the post's. */
export function variantState(post: PostState, publication: PublicationStatus | null | undefined): PostState {
  if (publication === "published") return "published";
  if (publication === "awaiting_confirmation") return "awaiting_confirmation";
  if (publication === "failed") return "failed";
  // The post counts as published only once every network is out; a network still on its way stays planned.
  if (publication && post === "published") return "scheduled";
  return post;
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

/** "9∶16" from a picture's size (the design writes ratios with U+2236). */
export function ratioOf(width: number | null | undefined, height: number | null | undefined): string {
  if (!width || !height) return "";
  const known: [number, string][] = [[9 / 16, "9∶16"], [4 / 5, "4∶5"], [1, "1∶1"], [1.91, "1,91∶1"], [16 / 9, "16∶9"], [3 / 4, "3∶4"]];
  const r = width / height;
  const best = known.reduce((a, b) => (Math.abs(b[0] - r) < Math.abs(a[0] - r) ? b : a));
  return Math.abs(best[0] - r) < 0.03 ? best[1] : `${width}∶${height}`;
}

const nbsp = (n: number) => n.toLocaleString("cs-CZ").replace(/\s/g, " ");

export function fileLabel(m: { file_name: string; mime_type: string; width: number | null; height: number | null; size_bytes: number } | null) {
  if (!m) return { name: "", size: "", type: "" };
  const size = m.width && m.height ? `${nbsp(m.width)} × ${nbsp(m.height)} px` : `${nbsp(Math.round(m.size_bytes / 1024))} kB`;
  const type = (m.mime_type.split("/")[1] ?? m.mime_type).replace("quicktime", "mov").replace("jpeg", "jpg").toUpperCase();
  return { name: m.file_name, size, type };
}

export function durationLabel(ms: number | null | undefined): string | undefined {
  if (!ms) return undefined;
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type DraftMedia = { file_name: string; mime_type: string; width: number | null; height: number | null; size_bytes: number; duration_ms: number | null; kind: string; url: string };

/** The editor's PostDraft from database rows (media already resolved to signed URLs). */
export function toPostDraft(input: {
  post: { id: string; title: string; brief: string; scheduled_at: string | null };
  timeZone: string;
  brand: string;
  campaign: string | null;
  author: { full_name: string; full_name_genitive: string | null } | null;
  approver: { full_name: string } | null;
  sharedMedia: DraftMedia[];
  variants: {
    network: PostVariantRow["network"];
    format: PostFormatValue;
    ratio: string | null;
    scheduled_at: string | null;
    caption: string;
    text_options: unknown;
    media: DraftMedia[];
    account: { name: string; handle: string | null };
  }[];
}): PostDraft {
  const { post, timeZone } = input;
  const cover = input.sharedMedia.find((m) => m.kind === "image") ?? input.variants.flatMap((v) => v.media).find((m) => m.kind === "image");
  const variants: PostVariant[] = input.variants.map((v) => {
    const file = v.media[0] ?? input.sharedMedia[0] ?? null;
    const when = v.scheduled_at ?? post.scheduled_at;
    const options = Array.isArray(v.text_options) ? (v.text_options as TextOption[]) : [];
    return {
      network: v.network,
      format: planFormat(v.format),
      ratio: v.ratio ?? ratioOf(file?.width, file?.height),
      time: when ? zonedParts(when, timeZone).time : "",
      text: v.caption,
      ...(options.length ? { textOptions: options } : {}),
      file: fileLabel(file),
      ...(durationLabel(file?.duration_ms) ? { duration: durationLabel(file?.duration_ms) } : {}),
    };
  });
  return {
    id: post.id,
    title: post.title,
    campaign: input.campaign ?? "",
    brand: input.brand,
    author: input.author?.full_name ?? "",
    authorGenitive: input.author?.full_name_genitive ?? input.author?.full_name ?? "",
    approver: input.approver?.full_name ?? "",
    date: post.scheduled_at ? zonedParts(post.scheduled_at, timeZone).date : "",
    brief: post.brief,
    media: { kind: "photo", src: cover?.url ?? "" },
    profile: Object.fromEntries(
      input.variants.map((v) => [v.network, { name: (v.account.handle ?? v.account.name).replace(/^@/, ""), detail: v.account.name }]),
    ),
    variants,
  };
}
