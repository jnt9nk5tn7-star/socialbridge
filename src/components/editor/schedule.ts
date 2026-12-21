import { NETWORK_LABEL, type Network, type PostDraft, type PublishPlan, type TimeAdvice } from "@/lib/domain";
import { percent, points } from "./parts";

/** The advice for a network, or a neutral one when the plan has none (the variant keeps its time). */
export function adviceFor(plan: PublishPlan, network: Network, fallbackTime: string): TimeAdvice {
  return (
    plan.advice[network] ?? {
      time: fallbackTime,
      metric: "interakcí",
      reason: "Pro tuto síť zatím nemáme dost vydaných příspěvků.",
      hours: [],
      scale: { compact: 0, full: 0 },
      slots: [fallbackTime],
      basis: "Bez podkladu",
      compared: "",
      method: "",
    }
  );
}

/** "19:00–19:59": the hour a time falls in. */
export function hourWindow(time: string) {
  const hour = time.slice(0, 2);
  return `${hour}:00–${hour}:59`;
}

/** Start of the hour a time falls in: "18:30" → "18:00". */
function hourStart(time: string) {
  return `${time.slice(0, 2)}:00`;
}

/** "7 příspěvků", "3 příspěvky", "1 příspěvek" */
export function postsCount(count: number) {
  const noun = count === 1 ? "příspěvek" : count >= 2 && count <= 4 ? "příspěvky" : "příspěvků";
  return `${count} ${noun}`;
}

/** The figures of "Proč právě 19:00?" derived from the hours and the variant's current time. */
export function adviceFacts(advice: TimeAdvice, current: string) {
  const best = advice.hours.find((item) => item.hour === advice.time);
  const baseline = advice.hours.find((item) => item.hour === hourStart(current));
  return {
    window: hourWindow(advice.time),
    lift: best && baseline ? points(best.value - baseline.value) : undefined,
    baselineHour: baseline?.hour,
    why: best
      ? `V okně ${hourWindow(advice.time)} má tento formát nejvyšší medián (${percent(best.value)}). První minuta je praktická volba pro plánování.`
      : advice.reason,
    sample: best
      ? `Vítězné okno má ${postsCount(best.count)}. Výsledek může ovlivnit i téma a kreativní zpracování. Čas můžeš změnit.`
      : undefined,
  };
}

/** "Instagram    /    Reel    /    Sever Outdoor    /    Ukázková data" */
export function adviceSubtitle(draft: PostDraft, network: Network, format: string) {
  return `${NETWORK_LABEL[network]}    /    ${format}    /    ${draft.brand}    /    Ukázková data`;
}
