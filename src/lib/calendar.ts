export const WEEKDAYS = ["Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota", "Neděle"] as const;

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
