import clsx from "clsx";
import Image from "next/image";
import { MONTHS, monthWeeks, toKey } from "@/lib/calendar";
import type { PlannedPost } from "@/lib/domain";
import type { MonthTheme } from "@/lib/demo";
import { STATE_DOT } from "./PostCard";

const WEEKDAY_SHORT = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];

/**
 * "Q / 4. kvartál 2026": three 436 × 548 month cards with a dot per post,
 * then "Témata kvartálu" with the theme of each month.
 */
export function QuarterView({
  year,
  quarter,
  today,
  posts,
  themes,
  onOpenMonth,
  onOpenWeek,
}: {
  year: number;
  quarter: number;
  today: Date;
  posts: PlannedPost[];
  themes: MonthTheme[];
  onOpenMonth: (firstOfMonth: Date) => void;
  onOpenWeek: (date: Date) => void;
}) {
  const months = [0, 1, 2].map((i) => quarter * 3 + i);
  const quarterThemes = months
    .map((month) => themes.find((theme) => theme.year === year && theme.month === month))
    .filter((theme): theme is MonthTheme => Boolean(theme));

  return (
    <>
      <div className="grid grid-cols-3 gap-[18px]">
        {months.map((month) => (
          <MiniMonth
            key={month}
            year={year}
            month={month}
            today={today}
            posts={posts}
            onOpenMonth={() => onOpenMonth(new Date(year, month, 1))}
            onOpenWeek={onOpenWeek}
          />
        ))}
      </div>

      {quarterThemes.length > 0 && (
        <section className="relative mt-[19px] h-[122px] rounded-[18px] border border-line bg-paper">
          <h2 className="absolute top-6 left-[21px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">
            Témata kvartálu
          </h2>
          <p className="absolute top-[62px] left-[21px] text-[14px] leading-[19px] font-medium tracking-[-0.01em] text-muted">
            {MONTHS[months[0]]} – {MONTHS[months[2]].toLowerCase()}
          </p>
          <div className="absolute top-[18px] right-[18px] left-[257px] flex gap-[19px]">
            {quarterThemes.map((theme) => (
              <button
                key={theme.title}
                type="button"
                onClick={() => onOpenMonth(new Date(theme.year, theme.month, 1))}
                className="flex h-[83px] min-w-0 flex-1 items-center gap-[14px] rounded-[13px] bg-bg px-[11px] text-left transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Image
                  src={theme.image}
                  alt=""
                  width={79}
                  height={61}
                  className="h-[61px] w-[79px] shrink-0 rounded-[9px] object-cover"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1 truncate whitespace-nowrap">
                  <span className="text-[13px] leading-[18px] font-medium tracking-[-0.005em] text-muted">
                    {MONTHS[theme.month]}
                  </span>
                  <span className="text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">{theme.title}</span>
                </span>
                <span aria-hidden="true" className="text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-primary">
                  →
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function MiniMonth({
  year,
  month,
  today,
  posts,
  onOpenMonth,
  onOpenWeek,
}: {
  year: number;
  month: number;
  today: Date;
  posts: PlannedPost[];
  onOpenMonth: () => void;
  onOpenWeek: (date: Date) => void;
}) {
  const todayKey = toKey(today);
  const weeks = monthWeeks(year, month);

  return (
    <section className="relative h-[548px] rounded-[18px] border border-line bg-paper">
      <button
        type="button"
        onClick={onOpenMonth}
        className="absolute top-[15px] right-5 left-5 flex h-[50px] items-center justify-between rounded-[12px] text-left focus-visible:outline-2 focus-visible:outline-primary"
      >
        <h2 className="text-[23px] leading-[32px] font-bold tracking-[-0.023em] text-ink">{MONTHS[month]}</h2>
        <span
          aria-hidden="true"
          className="flex h-[33px] w-[45px] items-center justify-center rounded-[10px] bg-hint text-[20px] leading-[27px] font-semibold tracking-[-0.023em] text-on-hint"
        >
          →
        </span>
      </button>
      <div className="absolute top-[81px] right-5 left-5 h-px bg-line" />

      <div className="absolute top-[95px] right-[21px] left-[21px] flex">
        {WEEKDAY_SHORT.map((name) => (
          <span
            key={name}
            className="flex h-[23px] flex-1 items-center justify-center pr-px text-[13px] leading-[18px] font-bold tracking-[-0.005em] text-muted"
          >
            {name}
          </span>
        ))}
      </div>

      <div className="absolute top-[134px] right-[21px] left-[21px] flex flex-col gap-1">
        {weeks.map((week) => (
          <div key={week[0].key} className="flex h-[55px]">
            {week.map((cell) => {
              if (!cell.inMonth) return <span key={cell.key} className="h-[55px] flex-1" />;
              const isToday = cell.key === todayKey;
              const dayPosts = posts
                .filter((post) => post.date === cell.key)
                .sort((a, b) => a.time.localeCompare(b.time));
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => onOpenWeek(cell.date)}
                  aria-label={`${cell.day}. ${month + 1}., ${dayPosts.length ? `${dayPosts.length} příspěvky` : "bez příspěvků"}`}
                  className="group relative h-[55px] flex-1 rounded-[11px] focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span
                    className={clsx(
                      "absolute top-px left-1/2 flex h-[32px] w-[36px] -translate-x-1/2 items-center justify-center rounded-[11px] text-[16px] leading-[22px] tracking-[-0.01em] transition-colors duration-200",
                      isToday
                        ? "bg-primary font-bold text-on-primary"
                        : clsx("font-semibold group-hover:bg-hint", cell.weekend ? "text-muted" : "text-ink"),
                    )}
                  >
                    {cell.day}
                  </span>
                  {dayPosts.length > 0 && (
                    <span className="absolute inset-x-0 top-[36px] flex h-[10px] items-center justify-center gap-1">
                      {dayPosts.slice(0, 3).map((post) => (
                        <span key={post.id} className="size-[7px] rounded-[3.5px]" style={{ background: STATE_DOT[post.state] }} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="absolute top-[488px] right-5 left-5 h-px bg-line" />
      <button
        type="button"
        onClick={onOpenMonth}
        className="absolute top-[496px] left-[21px] flex h-[42px] items-center gap-3 text-[14px] leading-[19px] font-bold tracking-[-0.01em] whitespace-nowrap text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
      >
        Zobrazit celý měsíc
        <span aria-hidden="true" className="text-[16px] leading-[22px]">
          →
        </span>
      </button>
    </section>
  );
}
