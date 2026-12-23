import { POST_FORMAT_LABEL, type HourResult, type Network, type PostFormat, type TimeAdvice } from "./domain";

/**
 * Recommended publication times (O01, O03, O04) from the profile's own published posts:
 * the median rate of each hour of publication, measured 72 hours after the post went out.
 * Pure functions, so the rule is tested without a database.
 */

/** How far back the advice looks. */
export const ADVICE_DAYS = 180;
/** A post is compared on its numbers after this many hours. */
export const ADVICE_AFTER_HOURS = 72;
/** Fewest posts the advice stands on, and fewest posts an hour needs to be compared. */
export const MIN_POSTS = 6;
export const MIN_PER_HOUR = 2;

/** One published post of the profile with its numbers about 72 hours after publication. */
export type AdviceSample = {
  format: string;
  /** Local weekday 0 (Sunday) – 6 and hour 0–23 of the publication, in the workspace time zone. */
  weekday: number;
  hour: number;
  impressions: number | null;
  reach: number | null;
  views: number | null;
  saves: number | null;
  clicks: number | null;
  engagement: number | null;
};

type Counter = keyof Omit<AdviceSample, "format" | "weekday" | "hour">;

/** A rate the hours are compared on: numerator per denominator, with the words the screens use. */
type Rate = {
  top: Counter;
  bottom: Counter;
  /** "Míra uložení", "Míra prokliku" */
  metric: string;
  /** "Počet uložení dělíme dosahem" */
  method: string;
  /** "nejvíc uložení na 100 oslovených lidí" */
  best: string;
};

const SAVES: Rate = { top: "saves", bottom: "reach", metric: "uložení", method: "Počet uložení dělíme dosahem", best: "nejvíc uložení na 100 oslovených lidí" };
const CLICKS: Rate = { top: "clicks", bottom: "impressions", metric: "prokliku", method: "Počet kliknutí dělíme počtem zobrazení", best: "nejvíc kliknutí na 100 zobrazení" };
const REACTIONS_REACH: Rate = { top: "engagement", bottom: "reach", metric: "interakcí", method: "Součet reakcí, komentářů, sdílení, uložení a kliknutí dělíme dosahem", best: "nejvíc interakcí na 100 oslovených lidí" };
const REACTIONS_VIEWS: Rate = { top: "engagement", bottom: "views", metric: "interakcí", method: "Součet reakcí, komentářů, sdílení a uložení dělíme počtem přehrání", best: "nejvíc interakcí na 100 přehrání" };
const REACTIONS_IMPRESSIONS: Rate = { top: "engagement", bottom: "impressions", metric: "interakcí", method: "Součet reakcí, komentářů, sdílení a kliknutí dělíme počtem zobrazení", best: "nejvíc interakcí na 100 zobrazení" };

/** The rates tried for each network, the most telling first; the first with enough data wins. */
const RATES: Record<Network, Rate[]> = {
  instagram: [SAVES, REACTIONS_REACH],
  linkedin: [CLICKS, REACTIONS_IMPRESSIONS],
  facebook: [REACTIONS_REACH, CLICKS],
  tiktok: [REACTIONS_VIEWS],
};

const WEEKDAY_IN = ["v neděli", "v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu"];
const WEEKDAYS = ["Neděle", "Pondělky", "Úterky", "Středy", "Čtvrtky", "Pátky", "Soboty"];

/** "7 příspěvků", "3 příspěvky", "1 příspěvek" */
function postsCount(count: number) {
  const noun = count === 1 ? "příspěvek" : count >= 2 && count <= 4 ? "příspěvky" : "příspěvků";
  return `${count} ${noun}`;
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The advice on real data, with the period it compares ("Pátky · 180 dní"). */
export type LiveAdvice = TimeAdvice & { period: string; posts: number };

/**
 * The best hour to publish a post of `format` on `weekday` from the profile's earlier posts, or null
 * when there are too few of them. It compares the same format on the same weekday first, then the
 * same format on any day, then any post on the same weekday, then all posts.
 */
export function computeAdvice(input: { network: Network; format: string; weekday: number; samples: AdviceSample[] }): LiveAdvice | null {
  const { network, format, weekday, samples } = input;
  const formatLabel = POST_FORMAT_LABEL[format as PostFormat] ?? format;
  const scopes = [
    { take: (s: AdviceSample) => s.format === format && s.weekday === weekday, which: `ve formátu ${formatLabel}`, when: WEEKDAY_IN[weekday], period: WEEKDAYS[weekday] },
    { take: (s: AdviceSample) => s.format === format, which: `ve formátu ${formatLabel}`, when: "v kterýkoli den", period: "Všechny dny" },
    { take: (s: AdviceSample) => s.weekday === weekday, which: "všech formátů", when: WEEKDAY_IN[weekday], period: WEEKDAYS[weekday] },
    { take: () => true, which: "všech formátů", when: "v kterýkoli den", period: "Všechny dny" },
  ];

  for (const scope of scopes) {
    const chosen = samples.filter(scope.take);
    for (const rate of RATES[network]) {
      const rated = chosen
        .filter((s) => s[rate.top] != null && (s[rate.bottom] ?? 0) > 0)
        .map((s) => ({ hour: s.hour, value: ((s[rate.top] as number) / (s[rate.bottom] as number)) * 100 }));
      if (rated.length < MIN_POSTS) continue;

      const byHour = new Map<number, number[]>();
      for (const r of rated) byHour.set(r.hour, [...(byHour.get(r.hour) ?? []), r.value]);
      const hours = [...byHour.entries()]
        .filter(([, values]) => values.length >= MIN_PER_HOUR)
        .map(([hour, values]) => ({ hour, value: median(values), count: values.length }));
      if (hours.length < 2) continue;

      const best = hours.reduce((a, b) => (b.value > a.value || (b.value === a.value && b.count > a.count) ? b : a));
      // At most four bars: the best hour and the hours with the most posts, in the order of the day.
      const shown = [best, ...hours.filter((h) => h !== best).sort((a, b) => b.count - a.count || Math.abs(a.hour - best.hour) - Math.abs(b.hour - best.hour))]
        .slice(0, 4)
        .sort((a, b) => a.hour - b.hour);
      const results: HourResult[] = shown.map((h) => ({ hour: `${pad(h.hour)}:00`, value: Math.round(h.value * 10) / 10, count: h.count }));
      const top = Math.max(...results.map((h) => h.value), 0.1);
      const time = `${pad(best.hour)}:00`;
      const shownValue = results.find((h) => h.hour === time)!.value;

      return {
        time,
        metric: rate.metric,
        reason: `Příspěvky vydané mezi ${time} a ${pad(best.hour)}:59 měly ${rate.best} (${shownValue.toLocaleString("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %).`,
        hours: results,
        // The prototype's tallest bars: 72 px in the compact chart, 185 px in the full one.
        scale: { compact: 72 / top, full: 185 / top },
        slots: results.map((h) => h.hour),
        basis: `${postsCount(rated.length)} ze stejného profilu`,
        compared: `${postsCount(rated.length)} ${scope.which} ze stejného profilu, ${rated.length === 1 ? "vydaný" : "vydaných"} ${scope.when} za posledních ${ADVICE_DAYS} dní.`,
        method: `${rate.method} každého příspěvku ${ADVICE_AFTER_HOURS} hodin po vydání. Výsledek násobíme stem a porovnáváme mediány podle hodiny vydání.`,
        period: `${scope.period}  ·  ${ADVICE_DAYS} dní`,
        posts: rated.length,
      };
    }
  }
  return null;
}
