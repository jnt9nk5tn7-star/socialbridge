import { fromKey, weekdayShortDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type Network, type PostDraft, type PostVariant } from "@/lib/domain";
import type { Step } from "./PostStepper";

/** The editor of a new post lives under /prispevky/novy; each variant has its own page. */
export const NEW_POST = "/prispevky/novy";

/**
 * Link to a variant's page. `state` keeps the caption chosen in "Upravit text" and the chosen
 * times while moving between the variants, the full-height preview and the schedule.
 */
export function variantHref(network: Network, page: "" | "text" | "nahled" = "", state?: DraftState) {
  const path = page ? `${NEW_POST}/${network}/${page}` : `${NEW_POST}/${network}`;
  return state ? withState(path, state) : path;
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

/** Choosing the publication times: "Kdy příspěvek vydat?" and the pages under it. */
export const TERMS = `${NEW_POST}/terminy`;
/** "Časová osa příspěvku" */
export const TIMELINE = `${NEW_POST}/osa`;
/** "Historie úprav" and "Porovnat texty Reelu" */
export const HISTORY = `${NEW_POST}/historie`;
/** "10 / Žádost o schválení" and "12 / Termíny potvrzeny": sending the draft for approval and the result. */
export const REQUEST = `${NEW_POST}/schvaleni`;
export const SCHEDULED = `${NEW_POST}/naplanovano`;
export const HISTORY_TEXTS = `${HISTORY}/texty`;
/** "O06–O10 / Den vydání": the publication day walked through as a demo, and its outcomes. */
export const PUBLICATION = `${NEW_POST}/vydani`;
/** "O08 / Výsledek po 72 hodinách" */
export const RESULT = `${NEW_POST}/vysledek`;
/** Pages of the results and settings sections these screens lead to (44 Výsledky značky, 21 Porovnání obsahu, S01 Sítě a účty, N11 Moje upozornění). */
export const BRAND_RESULTS = "/vysledky/znacka";
export const CONTENT_COMPARE = "/vysledky/porovnani";
export const ACCOUNTS = "/nastaveni/site";
export const NOTIFICATIONS = "/nastaveni/upozorneni";

/**
 * What the draft pages carry in the URL until drafts are saved: the caption picked in
 * "Upravit text" (?text=) and the time chosen for each network (?instagram=19:00).
 */
export type DraftState = { text?: string; times: Partial<Record<Network, string>> };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Reads the draft state from a page's search params, keeping only valid values. */
export function readDraftState(
  draft: PostDraft,
  query: Record<string, string | string[] | undefined>,
): DraftState {
  const withOptions = draft.variants.find((variant) => variant.textOptions);
  const text = typeof query.text === "string" && withOptions ? chosenOption(withOptions, query.text) : undefined;
  const times: DraftState["times"] = {};
  for (const variant of draft.variants) {
    const value = query[variant.network];
    if (typeof value === "string" && TIME.test(value)) times[variant.network] = value;
  }
  return { text, times };
}

/** `path` with the draft state as its query; `times` overrides the carried times. */
export function withState(path: string, state: DraftState, times: DraftState["times"] = {}) {
  const query = new URLSearchParams();
  if (state.text) query.set("text", state.text);
  for (const [network, time] of Object.entries({ ...state.times, ...times })) {
    if (time) query.set(network, time);
  }
  const search = query.toString().replaceAll("%3A", ":");
  return search ? `${path}?${search}` : path;
}

/** The time a variant goes out at: the one chosen on the way, or the variant's own. */
export function variantTime(variant: PostVariant, state: DraftState) {
  return state.times[variant.network] ?? variant.time;
}

/** "Čas vydání" of one network (41, 42) and its explanation (O03, O04). */
export function timeHref(network: Network, state: DraftState, page: "" | "proc" = "") {
  return withState(page ? `${TERMS}/${network}/${page}` : `${TERMS}/${network}`, state);
}

/**
 * The six stages of "Časová osa vydání" for a draft. `content` and `terms` are the second
 * lines of "Obsah" and "Termíny", which name what the page works on ("Instagram", "Vybrat
 * časy"). As in the prototype, the stages up to the one after the current lead to their
 * pages; later ones open "Časová osa příspěvku", as do Vydání and Výsledky.
 */
export function draftSteps(
  draft: PostDraft,
  { content, terms, active, state = { times: {} } }: { content: string; terms?: string; active: number; state?: DraftState },
): Step[] {
  const timeline = withState(TIMELINE, state);
  const pages = [
    withState(NEW_POST, state),
    variantHref(draft.variants[0].network, "", state),
    withState(TERMS, state),
    withState(REQUEST, state),
    timeline,
    timeline,
  ];
  const href = (i: number) => (i <= active + 1 ? pages[i] : timeline);
  return [
    { label: "Zadání", detail: draft.author, href: href(0) },
    { label: "Obsah", detail: content, href: href(1) },
    { label: "Termíny", detail: terms ?? weekdayShortDate(fromKey(draft.date)), href: href(2) },
    { label: "Schválení", detail: draft.approver, href: href(3) },
    { label: "Vydání", detail: "Automaticky", href: href(4) },
    { label: "Výsledky", detail: "Po 72 hodinách", href: href(5) },
  ];
}

/** Variants in order of publication, as the schedule lists them. */
export function byTime(variants: PostVariant[], state: DraftState = { times: {} }) {
  return [...variants].sort((a, b) => variantTime(a, state).localeCompare(variantTime(b, state)));
}

/** Outcomes walked through in the publication-day demo: O06, O07, O09 and O10. */
export type PublicationStage = "first" | "both" | "unconfirmed" | "retry";

/** Last segment of each outcome's page under /prispevky/novy/vydani. */
export const PUBLICATION_SLUG: Record<PublicationStage, string> = {
  first: "",
  both: "potvrzeno",
  unconfirmed: "neovereno",
  retry: "kontrola",
};

export function publicationHref(stage: PublicationStage, state: DraftState) {
  const slug = PUBLICATION_SLUG[stage];
  return withState(slug ? `${PUBLICATION}/${slug}` : PUBLICATION, state);
}
