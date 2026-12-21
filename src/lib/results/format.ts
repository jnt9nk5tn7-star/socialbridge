import type { Delta } from "@/lib/domain-results";

/**
 * Czech number and date formatting of the results screens ("289 640", "3,34 %", "+18,5 %",
 * "14. 11. – 11. 12. 2026"). Pure functions, shared by the server and the tests.
 */

const NBSP = " ";

/** "289 640": thousands split by a space, as in the prototype. */
export function formatCount(value: number) {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** "3,34 %" from a share 0–1. */
export function formatPercent(share: number, digits = 2) {
  return `${(share * 100).toFixed(digits).replace(".", ",")} %`;
}

/** "+18,5 %" or "−3,2 %" against the previous value; a dash when there is nothing to compare. */
export function percentDelta(current: number, previous: number): Delta {
  if (!previous) return { text: "–", trend: "none" };
  const change = ((current - previous) / previous) * 100;
  return signed(change, " %");
}

/** "+0,78 p. b." or "−0,06 p. b." between two shares 0–1. */
export function pointDelta(current: number | null, previous: number | null): Delta {
  if (current === null || previous === null) return { text: "–", trend: "none" };
  return signed((current - previous) * 100, " p. b.", 2);
}

function signed(value: number, unit: string, digits = 1): Delta {
  const rounded = Number(value.toFixed(digits));
  const text = `${rounded >= 0 ? "+" : "−"}${Math.abs(rounded).toFixed(digits).replace(".", ",")}${unit}`;
  return { text, trend: rounded >= 0 ? "up" : "down" };
}

/** "25 tis." for the chart's gridlines from ten thousand up, plain numbers below. */
export function formatTick(value: number) {
  if (value >= 10_000) return `${formatCount(value / 1000)} tis.`;
  return String(value);
}

/** The gridline step that fits the largest bar in four steps: 1, 2, 2.5 or 5 times a power of ten. */
export function niceMax(max: number) {
  if (max <= 0) return 100;
  const step = max / 4;
  const power = 10 ** Math.floor(Math.log10(step));
  const nice = [1, 2, 2.5, 5, 10].find((m) => m * power >= step) ?? 10;
  return Math.max(4, Math.round(nice * power * 4));
}

/** YYYY-MM-DD shifted by whole days. */
export function addDaysKey(key: string, days: number) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function parts(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

/** "10. 12." */
export function dayLabel(key: string) {
  const { m, d } = parts(key);
  return `${d}. ${m}.`;
}

/** "14. 11. – 11. 12. 2026", "5.–11. 12. 2026"; without the year for chart labels. */
export function rangeLabel(from: string, to: string, withYear = true) {
  const a = parts(from);
  const b = parts(to);
  const year = withYear ? ` ${b.y}` : "";
  if (a.y !== b.y) return `${a.d}. ${a.m}.${withYear ? ` ${a.y}` : ""} – ${b.d}. ${b.m}.${year}`;
  if (a.m === b.m) return `${a.d}.–${b.d}. ${b.m}.${year}`;
  return `${a.d}. ${a.m}. – ${b.d}. ${b.m}.${year}`;
}

const MONTHS_GENITIVE = [
  "ledna", "února", "března", "dubna", "května", "června",
  "července", "srpna", "září", "října", "listopadu", "prosince",
];

/** "10. prosince 2026 v 7:30" */
export function longWhen(date: string, time: string) {
  const { y, m, d } = parts(date);
  return `${d}. ${MONTHS_GENITIVE[m - 1]} ${y} v ${time.replace(/^0/, "")}`;
}

/** "10. 12. v 7:30" */
export function shortWhen(date: string, time: string) {
  return `${dayLabel(date)} v ${time.replace(/^0/, "")}`;
}

/** "18 z 19", "4 ze 4", "12 z 12": "ze" where the spoken genitive starts with a cluster (dvou, tří, čtyř, sedmi, sta …). */
export function outOf(part: number, whole: number) {
  const ze = /^([2347]|14|17|[2347]\d|1\d\d)$/.test(String(whole));
  return `${part} ${ze ? "ze" : "z"} ${whole}`;
}

/** "1 příspěvek", "3 příspěvky", "18 příspěvků" */
export function postsWord(n: number) {
  if (n === 1) return "příspěvek";
  if (n >= 2 && n <= 4) return "příspěvky";
  return "příspěvků";
}

/** "1 síť", "3 sítě", "5 sítí" */
export function networksLabel(n: number) {
  if (n === 1) return "1 síť";
  if (n >= 2 && n <= 4) return `${n} sítě`;
  return `${n} sítí`;
}

/** After "18 z 19": genitive, "z 1 příspěvku", "ze 4 příspěvků". */
export function postsOf(whole: number) {
  return whole === 1 ? "příspěvku" : "příspěvků";
}
