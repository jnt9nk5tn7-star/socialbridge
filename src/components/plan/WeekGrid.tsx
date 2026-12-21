import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { MONTHS, WEEKDAYS, addDays, monthWeeks, toKey, weekTitle } from "@/lib/calendar";
import { NETWORK_LABEL, POST_STATE_LABEL, type PlannedPost } from "@/lib/domain";
import { STATE_DOT } from "./PostCard";

/**
 * "Týdenní kalendář" (frames "T / …"): 1344 × 503, seven columns divided by 1 px lines,
 * a 65 px header with the date and weekday, posts as tall cards, "Volno" on empty days.
 * Columns follow the month grid: 191 px for Monday, 192 px with the line for the rest.
 */
const COLUMNS = "grid-cols-7";

export function WeekGrid({ monday, today, posts, canCreate = true }: { monday: Date; today: Date; posts: PlannedPost[]; canCreate?: boolean }) {
  const todayKey = toKey(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const sorted = [...posts].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div
      role="grid"
      aria-label={`Týden ${weekTitle(monday)}`}
      className={clsx("grid min-h-[503px] overflow-hidden rounded-[18px] border border-line bg-[var(--cal-bg)]", COLUMNS)}
    >
      {days.map((date, i) => {
        const key = toKey(date);
        const isToday = key === todayKey;
        const dayPosts = sorted.filter((post) => post.date === key);
        return (
          <div key={key} role="gridcell" className={clsx("flex min-w-0 flex-col", i > 0 && "border-l border-line")}>
            <div className="h-[66px] shrink-0 border-b border-line pt-[11px] pl-[13px]">
              <div
                className="flex h-[43px] items-center gap-2 whitespace-nowrap"
                aria-current={isToday ? "date" : undefined}
              >
                <span
                  className={clsx(
                    "text-[18px] leading-[25px] font-bold tracking-[-0.023em]",
                    isToday ? "rounded-[9px] bg-primary px-[6px] text-on-primary" : "text-ink",
                  )}
                >
                  {date.getDate()}.
                </span>
                <span
                  className={clsx(
                    "text-[15px] leading-[21px] font-semibold tracking-[-0.01em]",
                    isToday ? "text-primary" : "text-text",
                  )}
                >
                  {WEEKDAYS[i]}
                </span>
                {isToday && <span className="text-[12px] leading-[17px] font-bold tracking-[-0.005em] text-primary">dnes</span>}
              </div>
            </div>

            <div className="flex flex-col gap-[10px] px-[9px] pt-[13px] pb-5">
              {dayPosts.length > 0 ? (
                dayPosts.map((post) => <WeekPostCard key={post.id} post={post} />)
              ) : !canCreate || key < todayKey ? (
                <p className="flex h-[54px] w-full items-center justify-center rounded-[11px] bg-[var(--week-card)] text-[13px] leading-[18px] font-medium tracking-[-0.005em] text-muted">
                  Volno
                </p>
              ) : (
                <Link
                  href={`/prispevky/novy?datum=${key}`}
                  aria-label={`Volno, přidat příspěvek na ${date.getDate()}. ${date.getMonth() + 1}.`}
                  className="flex h-[54px] w-full items-center justify-center rounded-[11px] bg-[var(--week-card)] text-[13px] leading-[18px] font-medium tracking-[-0.005em] text-muted transition-colors duration-200 hover:bg-hint hover:text-on-hint focus-visible:outline-2 focus-visible:outline-primary"
                >
                  Volno
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** A post in the week: a card as wide as the day, 3∶4 photo, network and time, title, state. */
function WeekPostCard({ post }: { post: PlannedPost }) {
  return (
    <Link
      href={`/prispevky/${post.id}`}
      aria-label={`${post.title}, ${NETWORK_LABEL[post.network]}, ${post.time}, ${POST_STATE_LABEL[post.state]}`}
      className="flex w-full min-w-0 flex-col rounded-[13px] bg-[var(--week-card)] p-[7px] pb-3 transition-[filter] duration-200 hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-primary"
    >
      {post.image ? (
        <Image src={post.image} alt="" width={240} height={320} className="aspect-[3/4] max-h-[240px] w-full rounded-[9px] object-cover" />
      ) : (
        <span aria-hidden="true" className="block aspect-[3/4] max-h-[240px] w-full rounded-[9px] bg-well" />
      )}
      <span className="mt-3 flex h-[22px] items-center gap-[7px] px-[5px]">
        <NetworkBadge network={post.network} size={19} />
        <span className="text-[14px] leading-[19px] font-semibold tracking-[-0.01em] text-text">{post.time}</span>
      </span>
      <span className="mt-2 truncate px-[5px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">{post.title}</span>
      <span className="mt-1.5 flex h-[22px] items-center gap-[6px] px-[5px]">
        <span className="size-[7px] rounded-[3.5px]" style={{ background: STATE_DOT[post.state] }} />
        <span className="text-[13px] leading-[18px] font-semibold tracking-[-0.005em] text-muted">{POST_STATE_LABEL[post.state]}</span>
      </span>
    </Link>
  );
}

/** "Týdny v měsíci": the weeks of the shown week's month, with a jump to the whole month. */
export function WeeksInMonth({
  monday,
  onSelectWeek,
  onOpenMonth,
}: {
  monday: Date;
  onSelectWeek: (monday: Date) => void;
  onOpenMonth: (firstOfMonth: Date) => void;
}) {
  // A week belongs to the month of its Thursday, as ISO weeks do ("Týden 49" is in December).
  const thursday = addDays(monday, 3);
  const year = thursday.getFullYear();
  const month = thursday.getMonth();
  const activeKey = toKey(monday);
  const weeks = monthWeeks(year, month).map((week) => week[0]);

  return (
    <section className="relative mt-[19px] h-[165px] rounded-[18px] border border-line bg-paper">
      <h2 className="absolute top-[17px] left-[21px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">
        {MONTHS[month]} {year}
      </h2>
      <button
        type="button"
        onClick={() => onOpenMonth(new Date(year, month, 1))}
        className="absolute top-[11px] right-[21px] flex h-[35px] w-[137px] items-center justify-center rounded-[10px] bg-hint text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-on-hint transition-[filter] duration-200 hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-primary"
      >
        Celý měsíc
      </button>
      <div className="absolute top-[66px] right-[19px] left-[18px] flex h-[75px] items-center gap-[10px]">
        {weeks.map((cell) => {
          const active = cell.key === activeKey;
          return (
            <button
              key={cell.key}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectWeek(cell.date)}
              className={clsx(
                "flex h-[72px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[12px] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
                active ? "bg-hint" : "bg-bg hover:bg-hint/60",
              )}
            >
              <span
                className={clsx(
                  "text-[13px] leading-[18px] font-semibold tracking-[-0.005em]",
                  active ? "text-on-hint" : "text-muted",
                )}
              >
                Týden {cell.isoWeek}
              </span>
              <span className="text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">
                {weekTitle(cell.date, false)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
