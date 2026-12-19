import clsx from "clsx";
import { WEEKDAYS, monthWeeks, toKey } from "@/lib/calendar";

/**
 * "Měsíční mřížka": 1344 px wide, 41 px weekday header, 130 px week rows,
 * 1 px lines, 18 px outer radius. Posts are added in phase 2.
 */
/**
 * In the design every column is 192 px and the frame clips the first one by its 1 px border,
 * so at full width the first column is 191 px. Narrower screens share the width evenly.
 */
const COLUMNS = "grid-cols-7 xl:grid-cols-[191px_repeat(6,192px)]";

export function MonthGrid({
  year,
  month,
  today,
  busyDays = new Set<string>(),
}: {
  year: number;
  month: number;
  today: Date;
  busyDays?: Set<string>;
}) {
  const weeks = monthWeeks(year, month);
  const todayKey = toKey(today);

  return (
    <div className="overflow-hidden rounded-[18px] border border-line bg-[var(--cal-bg)]">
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
            const background = isToday
              ? "var(--cal-today)"
              : !cell.inMonth
                ? "var(--cal-outside)"
                : cell.weekend && busyDays.has(cell.key)
                  ? "var(--cal-weekend-busy)"
                  : "var(--cal-bg)";
            return (
              <div
                key={cell.key}
                role="gridcell"
                aria-current={isToday ? "date" : undefined}
                className={clsx("relative h-[129px]", i > 0 && "border-l border-line")}
                style={{ background }}
              >
                <div className="absolute top-1 left-[7px] flex h-[25px] w-[175px] items-center gap-[6px]">
                  <span
                    className={clsx(
                      "flex h-[25px] w-[27px] items-center justify-center rounded-[9px] text-[14px] leading-[19px] font-bold tracking-[-0.01em]",
                      isToday ? "bg-primary text-on-primary" : cell.inMonth ? "text-ink" : "text-[var(--cal-outside-text)]",
                    )}
                  >
                    {cell.day}
                  </span>
                  {isToday && (
                    <span className="text-[12px] leading-[17px] font-bold tracking-[-0.005em] text-primary">Dnes</span>
                  )}
                  {i === 0 && cell.inMonth && !isToday && (
                    <span className="absolute top-[5px] left-[145px] text-[11px] leading-[15px] font-semibold tracking-[-0.005em] text-[var(--cal-week-label)]">
                      T{cell.isoWeek}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
