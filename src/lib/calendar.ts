export const WEEKDAYS = ["Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota", "Neděle"] as const;

export const WEEKDAYS_SHORT = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"] as const;

export const MONTHS = [
  "Leden",
  "Únor",
  "Březen",
  "Duben",
  "Květen",
  "Červen",
  "Červenec",
  "Srpen",
  "Září",
  "Říjen",
  "Listopad",
  "Prosinec",
] as const;

/** Month names in the genitive, as dates are written: "18. prosince". */
const MONTHS_GENITIVE = [
  "ledna",
  "února",
  "března",
  "dubna",
  "května",
  "června",
  "července",
  "srpna",
  "září",
  "října",
  "listopadu",
  "prosince",
] as const;

export type DayCell = {
  date: Date;
  key: string; // YYYY-MM-DD
  day: number;
  inMonth: boolean;
  weekend: boolean;
  isoWeek: number;
};

export function toKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isoWeek(date: Date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

/** Weeks (Monday first) covering the given month, as in the prototype's month grid. */
export function monthWeeks(year: number, month: number): DayCell[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // 0 = Monday
  const start = new Date(year, month, 1 - offset);
  const last = new Date(year, month + 1, 0);
  const lastOffset = 6 - ((last.getDay() + 6) % 7);
  const end = new Date(year, month + 1, lastOffset);

  const weeks: DayCell[][] = [];
  for (let cursor = new Date(start); cursor <= end; ) {
    const week: DayCell[] = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(cursor);
      week.push({
        date,
        key: toKey(date),
        day: date.getDate(),
        inMonth: date.getMonth() === month,
        weekend: i >= 5,
        isoWeek: isoWeek(date),
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Monday of the week that contains `date`. */
export function startOfWeek(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function fromKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "30. 11." */
export function shortDate(date: Date) {
  return `${date.getDate()}. ${date.getMonth() + 1}.`;
}

/** "Pátek 18. prosince", or with the year "Pátek 18. prosince 2026". */
export function longDate(date: Date, withYear = false) {
  const text = `${WEEKDAYS[(date.getDay() + 6) % 7]} ${date.getDate()}. ${MONTHS_GENITIVE[date.getMonth()]}`;
  return withYear ? `${text} ${date.getFullYear()}` : text;
}

/** "Pá 18. 12." */
export function weekdayShortDate(date: Date) {
  return `${WEEKDAYS_SHORT[(date.getDay() + 6) % 7]} ${shortDate(date)}`;
}

/** Week range as in the prototype: "30. 11. – 6. 12. 2026", "28. 12. – 3. 1. 2027". */
export function weekTitle(monday: Date, withYear = true) {
  const sunday = addDays(monday, 6);
  const range = `${shortDate(monday)} – ${shortDate(sunday)}`;
  return withYear ? `${range} ${sunday.getFullYear()}` : range;
}

/** 0-based quarter of the year. */
export function quarterOf(date: Date) {
  return Math.floor(date.getMonth() / 3);
}
