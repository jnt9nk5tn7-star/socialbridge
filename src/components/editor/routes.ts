import { fromKey, weekdayShortDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type Network, type PostDraft, type PostVariant } from "@/lib/domain";
import type { Step } from "./PostStepper";

/** The editor of a new post lives under /prispevky/novy; each variant has its own page. */
export const NEW_POST = "/prispevky/novy";

/**
 * Link to a variant's page. `text` keeps the caption chosen in "Upravit text" while moving
 * between the variants and the full-height preview.
 */
export function variantHref(network: Network, page: "" | "text" | "nahled" = "", text?: string) {
  const path = page ? `${NEW_POST}/${network}/${page}` : `${NEW_POST}/${network}`;
  return text ? `${path}?text=${encodeURIComponent(text)}` : path;
}

/** The caption a variant shows: the chosen text option, or its own text. */
export function variantText(variant: PostVariant, chosen?: string) {
  return variant.textOptions?.find((option) => option.id === chosen)?.text ?? variant.text;
}

/** Id of the text option in use, so only a real choice is carried in links. */
export function chosenOption(variant: PostVariant, chosen?: string) {
  return variant.textOptions?.some((option) => option.id === chosen) ? chosen : undefined;
}

/** "Instagram  /  Reel" */
export function variantLabel(variant: PostVariant, separator = "  /  ") {
  return `${NETWORK_LABEL[variant.network]}${separator}${POST_FORMAT_LABEL[variant.format]}`;
}

const NUMBER_WORD = ["", "Jedna", "Dvě", "Tři", "Čtyři"];
const TEXT_COUNT = ["", "Jeden text", "Dva texty", "Tři texty", "Čtyři texty"];

/** "Dvě sítě, jeden námět" */
export function networksTitle(count: number) {
  if (count === 1) return "Jedna síť, jeden námět";
  return `${count <= 4 ? NUMBER_WORD[count] : count} ${count <= 4 ? "sítě" : "sítí"}, jeden námět`;
}

/** "2 varianty" */
export function variantsCount(count: number) {
  return `${count} ${count === 1 ? "varianta" : count <= 4 ? "varianty" : "variant"}`;
}

/** "Dva texty" */
export function textsCount(count: number) {
  return TEXT_COUNT[count] ?? `${count} textů`;
}

/** "Na LinkedInu zůstane původní text." needs the networks in the locative. */
export const NETWORK_LOCATIVE: Record<Network, string> = {
  instagram: "Instagramu",
  facebook: "Facebooku",
  linkedin: "LinkedInu",
  tiktok: "TikToku",
};

/**
 * The six stages of "Časová osa vydání" for a draft. `content` is the second line of "Obsah",
 * which names what the page edits ("2 varianty", "Instagram", "Úprava textu", "Reel").
 * Termíny, Schválení, Vydání and Výsledky get links once their screens exist.
 */
export function draftSteps(draft: PostDraft, content: string): Step[] {
  return [
    { label: "Zadání", detail: draft.author, href: NEW_POST },
    { label: "Obsah", detail: content, href: variantHref(draft.variants[0].network) },
    { label: "Termíny", detail: weekdayShortDate(fromKey(draft.date)) },
    { label: "Schválení", detail: draft.approver },
    { label: "Vydání", detail: "Automaticky" },
    { label: "Výsledky", detail: "Po 72 hodinách" },
  ];
}

/** Variants in order of publication, as the schedule lists them. */
export function byTime(variants: PostVariant[]) {
  return [...variants].sort((a, b) => a.time.localeCompare(b.time));
}
