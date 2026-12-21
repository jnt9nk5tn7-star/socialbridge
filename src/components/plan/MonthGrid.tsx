import clsx from "clsx";
import Link from "next/link";
import { WEEKDAYS, monthWeeks, toKey } from "@/lib/calendar";
import type { PlannedPost } from "@/lib/domain";
import { AddPostSlot, MonthPostCard } from "./PostCard";

/**
 * "Měsíční mřížka": 1344 px wide, 41 px weekday header, 1 px lines, 18 px outer radius.
 * The weeks share 650 px, so a five-week month has 130 px rows, a six-week month
 * 108.33 px and a four-week month 162.5 px (Figma 17:1530–17:1534).
 *
 * In the design every column is 192 px and the frame clips the first one by its 1 px border,
 * so at full width the first column is 191 px. Narrower screens share the width evenly.
 */
const COLUMNS = "grid-cols-7";

const WEEKS_HEIGHT = 650;
/** Posts start 33 px below the top of a day; cards are 42 px with a 4 px gap. */
const POSTS_TOP = 33;
const CARD_STEP = 46;

/** How many cards fit in a day: two in 130 px and 162.5 px rows, one in 108.33 px rows. */
function postsPerDay(cellHeight: number) {
  return Math.max(1, Math.floor((cellHeight - POSTS_TOP - 1 + 4) / CARD_STEP));
}

/** First day after today with nothing planned: the prototype offers "Přidat příspěvek" there. */
function nextFreeDay(todayKey: string, taken: Map<string, unknown>) {
  const [y, m, d] = todayKey.split("-").map(Number);
  for (let i = 1; i <= 366; i++) {
    const key = toKey(new Date(y, m - 1, d + i));
    if (!taken.has(key)) return key;
  }
  return undefined;
}

export function MonthGrid({
  year,
  month,
  today,
  posts,
  onOpenWeek,
  canCreate = true,
}: {
  year: number;
  month: number;
  today: Date;
  posts: PlannedPost[];
  onOpenWeek?: (date: Date) => void;
  /** Approvers and analysts do not create posts: no "new post" on empty days. */
  canCreate?: boolean;
}) {
  const weeks = monthWeeks(year, month);
  const todayKey = toKey(today);

  const byDay = new Map<string, PlannedPost[]>();
  for (const post of [...posts].sort((a, b) => a.time.localeCompare(b.time))) {
    byDay.set(post.date, [...(byDay.get(post.date) ?? []), post]);
  }
  const freeDay = nextFreeDay(todayKey, byDay);
  const rowHeight = WEEKS_HEIGHT / weeks.length;
  const cellHeight = rowHeight - 1;
  const perDay = postsPerDay(cellHeight);

  return (
    <div role="grid" className="overflow-hidden rounded-[18px] border border-line bg-[var(--cal-bg)]">
      <div role="row" className={clsx("grid h-10 bg-[var(--cal-head)]", COLUMNS)}>
        {WEEKDAYS.map((name, i) => (
          <div
            key={name}
            role="columnheader"
            className={clsx(
              "flex items-center px-[13px] text-[13px] first:pl-3 leading-[18px] font-bold tracking-[-0.005em]",
              i >= 5 ? "text-[var(--cal-head-weekend)]" : "text-[var(--cal-head-text)]",
            )}
          >
            {name}
          </div>
        ))}
      </div>

      {weeks.map((week) => (
        <div key={week[0].key} role="row" className={clsx("grid border-t border-line", COLUMNS)}>
          {week.map((cell, i) => {
            const isToday = cell.key === todayKey;
            const dayPosts = cell.inMonth ? (byDay.get(cell.key) ?? []) : [];
            const background = isToday
              ? "var(--cal-today)"
              : !cell.inMonth
                ? "var(--cal-outside)"
                : cell.weekend
                  ? "var(--cal-weekend)"
                  : "var(--cal-bg)";
            return (
              <div
                key={cell.key}
                role="gridcell"
                aria-current={isToday ? "date" : undefined}
                className={clsx("group relative", i > 0 && "border-l border-line")}
                style={{ background, height: cellHeight }}
              >
                {canCreate && cell.inMonth && cell.key >= todayKey && dayPosts.length === 0 && cell.key !== freeDay && (
                  // An empty day from today on opens a new post for that date, as in the prototype.
                  <Link
                    href={`/prispevky/novy?datum=${cell.key}`}
                    aria-label={`Nový příspěvek na ${cell.day}. ${cell.date.getMonth() + 1}.`}
                    className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                  />
                )}
                <div className="absolute top-1 right-[7px] left-[7px] flex h-[25px] items-center gap-[6px]">
                  <button
                    type="button"
                    onClick={() => onOpenWeek?.(cell.date)}
                    aria-label={`Otevřít týden ${cell.isoWeek}`}
                    className={clsx(
                      "relative flex h-[25px] w-[27px] items-center justify-center rounded-[9px] text-[14px] leading-[19px] font-bold tracking-[-0.01em]",
                      "transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
                      isToday
                        ? "bg-primary text-on-primary"
                        : cell.inMonth
                          ? "text-ink hover:bg-hint"
                          : "text-[var(--cal-outside-text)] hover:bg-hint",
                    )}
                  >
                    {cell.day}
                  </button>
                  {isToday && (
                    <span className="text-[12px] leading-[17px] font-bold tracking-[-0.005em] text-primary">Dnes</span>
                  )}
                  {dayPosts.length > perDay && (
                    <span className="ml-auto pr-1 text-[11px] leading-[15px] font-semibold tracking-[-0.005em] text-muted">
                      +{dayPosts.length - perDay} další
                    </span>
                  )}
                  {i === 0 && dayPosts.length <= perDay && (
                    <span className="absolute top-[5px] right-[2px] text-[11px] leading-[15px] font-semibold tracking-[-0.005em] text-[var(--cal-week-label)]">
                      T{cell.isoWeek}
                    </span>
                  )}
                </div>

                {(dayPosts.length > 0 || (cell.inMonth && cell.key === freeDay)) && (
                  <div className="absolute top-[33px] right-[6px] left-[6px] flex flex-col items-stretch gap-1">
                    {dayPosts.slice(0, perDay).map((post) => (
                      <MonthPostCard key={post.id} post={post} />
                    ))}
                    {canCreate && cell.inMonth && cell.key === freeDay && <AddPostSlot date={cell.key} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
