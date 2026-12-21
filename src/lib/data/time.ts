/** Local date (YYYY-MM-DD) and time (HH:MM) of an instant in a time zone. */
export function zonedParts(instant: string | Date, timeZone: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(typeof instant === "string" ? new Date(instant) : instant);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** The instant of a local date and time in a time zone (handles summer time). */
export function zonedInstant(date: string, time: string, timeZone: string): Date {
  const guess = new Date(`${date}T${time}:00Z`);
  // Shift by the zone's offset at that moment, then once more in case the offset changed in between.
  let result = guess;
  for (let i = 0; i < 2; i++) {
    const local = zonedParts(result, timeZone);
    const asUtc = new Date(`${local.date}T${local.time}:00Z`);
    result = new Date(result.getTime() + (guess.getTime() - asUtc.getTime()));
  }
  return result;
}

/** UTC bounds that surely contain the local days from..to (inclusive), for a database filter. */
export function utcRangeForLocalDays(from: string, to: string): { gte: string; lt: string } {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 1);
  end.setUTCDate(end.getUTCDate() + 2);
  return { gte: start.toISOString(), lt: end.toISOString() };
}
