import clsx from "clsx";
import type { HourResult } from "@/lib/domain";
import { percent } from "../parts";

/**
 * "Medián podle hodiny" laid out fluidly: a bar per hour, the recommended hour in terracotta.
 * Compact in "Kdy příspěvek vydat?", full with the post counts in "Proč právě…".
 */
export function AdviceChart({ hours, best, scale, size }: { hours: HourResult[]; best: string; scale: number; size: "compact" | "full" }) {
  const full = size === "full";
  const height = full ? 220 : 96;
  return (
    <ul className="flex items-end border-b border-line" style={{ height: height + (full ? 30 : 24) }} aria-label="Medián podle hodiny vydání">
      {hours.map((item) => {
        const top = item.hour === best;
        const bar = Math.max(4, Math.round(item.value * scale));
        return (
          <li key={item.hour} className="flex flex-1 flex-col items-center" aria-label={`${item.hour}: ${percent(item.value)}, ${item.count} příspěvků`}>
            <span className={clsx("font-bold tracking-[-0.01em] whitespace-nowrap", full ? "mb-1.5 text-[16px] leading-[22px]" : "mb-1 text-[13px] leading-[18px]", top ? "text-primary" : "text-text")}>
              {percent(item.value)}
            </span>
            <span
              aria-hidden="true"
              className={clsx("w-[64%] rounded-t-[7px] rounded-b-[1px]", top ? "bg-primary" : "bg-[var(--bar)]")}
              style={{ height: bar }}
            />
          </li>
        );
      })}
    </ul>
  );
}

/** Hour labels under the chart (and "n = 7" in the full one). */
export function AdviceChartLabels({ hours, best, size }: { hours: HourResult[]; best: string; size: "compact" | "full" }) {
  return (
    <div aria-hidden="true" className="mt-2 flex">
      {hours.map((item) => {
        const top = item.hour === best;
        return (
          <span key={item.hour} className="flex flex-1 flex-col items-center">
            <span className={clsx("whitespace-nowrap", size === "full" ? "text-[14px] leading-[20px]" : "text-[12px] leading-[17px]", top ? "font-bold text-primary" : "font-semibold text-muted")}>
              {item.hour}
            </span>
            {size === "full" && <span className="text-[12px] leading-[17px] font-medium text-muted">{`n = ${item.count}`}</span>}
          </span>
        );
      })}
    </div>
  );
}
