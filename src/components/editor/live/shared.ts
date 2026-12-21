import { fromKey, weekdayShortDate } from "@/lib/calendar";
import type { Network, PostFormat } from "@/lib/domain";
import type { Step } from "../PostStepper";

/** Where the live editor's pages are; the post travels as ?id=. */
export const LIVE = {
  brief: (id?: string) => (id ? `/prispevky/novy?id=${id}` : "/prispevky/novy"),
  variant: (id: string, network: Network, variantId: string) => `/prispevky/novy/${network}?id=${id}&v=${variantId}`,
  text: (id: string, network: Network, variantId: string) => `/prispevky/novy/${network}/text?id=${id}&v=${variantId}`,
  terms: (id: string, draft?: TermsDraft) => `/prispevky/novy/terminy?id=${id}${draft ? `&d=${draft.date}&t=${encodeTimes(draft.times)}` : ""}`,
  why: (id: string, network: Network, variantId: string, draft: TermsDraft) =>
    `/prispevky/novy/terminy/${network}/proc?id=${id}&v=${variantId}&d=${draft.date}&t=${encodeTimes(draft.times)}`,
  request: (id: string) => `/prispevky/novy/schvaleni?id=${id}`,
  scheduled: (id: string) => `/prispevky/novy/naplanovano?id=${id}`,
  timeline: (id: string) => `/prispevky/novy/osa?id=${id}`,
  history: (id: string) => `/prispevky/novy/historie?id=${id}`,
};

/** The day and times picked in "Kdy příspěvek vydat?" but not saved yet, carried to "Proč právě…" and back. */
export type TermsDraft = { date: string; times: Record<string, string> };

/** "<variant id>_HH:MM.<variant id>_HH:MM" for a link. */
export function encodeTimes(times: Record<string, string>) {
  return Object.entries(times)
    .filter(([, t]) => /^\d{2}:\d{2}$/.test(t))
    .map(([id, t]) => `${id}_${t}`)
    .join(".");
}

/** The day and times of a link, when they are valid; unknown variants are left out. */
export function parseTermsDraft(date: unknown, times: unknown, variantIds: string[]): TermsDraft | null {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const out: Record<string, string> = {};
  if (typeof times === "string") {
    for (const part of times.split(".")) {
      const [id, t] = part.split("_");
      if (variantIds.includes(id) && /^\d{2}:\d{2}$/.test(t ?? "")) out[id] = t;
    }
  }
  return { date, times: out };
}

/** Formats each network takes, the first being the default for a photo. */
export const NETWORK_FORMATS: Record<Network, PostFormat[]> = {
  instagram: ["photo", "carousel", "reel", "story"],
  facebook: ["text", "photo", "carousel", "video", "story"],
  linkedin: ["text", "photo", "carousel", "video"],
  tiktok: ["video", "carousel"],
};

/** The format a network gets from the attached media. */
export function defaultFormat(network: Network, media: { kind: string }[]): PostFormat {
  const video = media.some((m) => m.kind === "video");
  if (video) return network === "instagram" ? "reel" : "video";
  if (media.length > 1) return "carousel";
  // LinkedIn and Facebook also take a post with no picture.
  if (!media.length && (network === "linkedin" || network === "facebook")) return "text";
  return network === "tiktok" ? "carousel" : "photo";
}

/** "1 080 × 1 920 px" */
export function pixels(width: number | null, height: number | null) {
  if (!width || !height) return "";
  const n = (x: number) => x.toLocaleString("cs-CZ");
  return `${n(width)} × ${n(height)} px`;
}

/** "0:18" */
export function duration(ms: number | null) {
  if (!ms) return "";
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** "9∶16" from a picture's size. */
export function ratio(width: number | null, height: number | null) {
  if (!width || !height) return "";
  const r = width / height;
  const known: [number, string][] = [[9 / 16, "9∶16"], [4 / 5, "4∶5"], [1, "1∶1"], [1.91, "1,91∶1"], [16 / 9, "16∶9"], [3 / 4, "3∶4"]];
  const best = known.reduce((a, b) => (Math.abs(b[0] - r) < Math.abs(a[0] - r) ? b : a));
  return best[1];
}

/** The six stages of "Časová osa vydání" for a saved post. */
export function liveSteps(input: {
  id?: string;
  author: string;
  content: string;
  date: string;
  approver: string;
  firstVariant?: { network: Network; id: string };
}): Step[] {
  const { id } = input;
  return [
    { label: "Zadání", detail: input.author, href: LIVE.brief(id) },
    { label: "Obsah", detail: input.content, href: id && input.firstVariant ? LIVE.variant(id, input.firstVariant.network, input.firstVariant.id) : undefined },
    { label: "Termíny", detail: input.date ? weekdayShortDate(fromKey(input.date)) : "Vybrat den", href: id ? LIVE.terms(id) : undefined },
    { label: "Schválení", detail: input.approver || "Vybrat", href: id ? LIVE.request(id) : undefined },
    { label: "Vydání", detail: "Automaticky", href: id ? LIVE.timeline(id) : undefined },
    { label: "Výsledky", detail: "Po 72 hodinách", href: id ? LIVE.timeline(id) : undefined },
  ];
}

/**
 * What still stops a variant from going out, or null when it is ready. Only a text post needs no
 * picture or video, and only a text post needs a caption: media posts may go out without one.
 */
export function missing(post: { media: readonly unknown[] }, variant: { format: string; caption: string }) {
  if (!post.media.length && variant.format !== "text") return "Chybí fotka nebo video";
  if (!variant.caption.trim() && variant.format === "text") return "Chybí text";
  return null;
}
