import { addDays, fromKey, shortDate, toKey, WEEKDAYS, weekdayShortDate } from "@/lib/calendar";
import type { Member, PostFormat } from "@/lib/domain";

const ACCUSATIVE = ["pondělí", "úterý", "středu", "čtvrtek", "pátek", "sobotu", "neděli"];
const LOCATIVE = ["v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu", "v neděli"];

function weekday(key: string) {
  return (fromKey(key).getDay() + 6) % 7;
}

/** "na středu" */
export function onWeekday(key: string) {
  return `na ${ACCUSATIVE[weekday(key)]}`;
}

/** "ve středu", "v pátek" */
export function inWeekday(key: string) {
  return LOCATIVE[weekday(key)];
}

/** "St 16. 12. v 19:00" */
export function dayAndTime(key: string, time: string) {
  return `${weekdayShortDate(fromKey(key))} v ${time}`;
}

/** "Čtvrtek 17. 12. v 15:00" */
export function longDayAndTime(key: string, time: string) {
  return `${WEEKDAYS[weekday(key)]} ${shortDate(fromKey(key))} v ${time}`;
}

/** "dnes", "včera", "zítra" or "St 16. 12." for a date seen from `today`. */
export function relativeDay(key: string, today: string) {
  const today0 = fromKey(today);
  if (key === today) return "dnes";
  if (key === toKey(addDays(today0, -1))) return "včera";
  if (key === toKey(addDays(today0, 1))) return "zítra";
  return weekdayShortDate(fromKey(key));
}

/** "Dnes v 11:24", "Včera v 15:12" for a local date-time YYYY-MM-DDTHH:MM. */
export function activityTime(at: string, today: string) {
  const [key, time] = at.split("T");
  const day = relativeDay(key, today);
  return `${day[0].toUpperCase()}${day.slice(1)} v ${time}`;
}

/** Past tense for the member's gender: "schválil" → "schválila". */
export function past(member: Member, masculine: string) {
  return member.feminine ? `${masculine}a` : masculine;
}

/**
 * A format as a noun in the sentences of "Rozhodnout po sítích": "Schválit fotku a vrátit
 * Reel", "Komentář k Reelu", "Kontrola opraveného Reelu". `long` is the fuller word used in
 * explanations ("Fotografie na LinkedInu se naplánuje samostatně").
 */
export const FORMAT_NOUN: Record<
  PostFormat,
  { nom: string; long: string; acc: string; gen: string; dat: string; feminine: boolean }
> = {
  photo: { nom: "Fotka", long: "Fotografie", acc: "fotku", gen: "fotky", dat: "fotce", feminine: true },
  carousel: { nom: "Karusel", long: "Karusel", acc: "karusel", gen: "karuselu", dat: "karuselu", feminine: false },
  reel: { nom: "Reel", long: "Reel", acc: "Reel", gen: "Reelu", dat: "Reelu", feminine: false },
  video: { nom: "Video", long: "Video", acc: "video", gen: "videa", dat: "videu", feminine: false },
  story: { nom: "Příběh", long: "Příběh", acc: "příběh", gen: "příběhu", dat: "příběhu", feminine: false },
  text: { nom: "Text", long: "Textový příspěvek", acc: "text", gen: "textu", dat: "textu", feminine: false },
};
