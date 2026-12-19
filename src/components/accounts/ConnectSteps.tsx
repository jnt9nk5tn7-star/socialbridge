import clsx from "clsx";
import { Fragment } from "react";

const STEPS = ["Síť", "Profil", "Oprávnění", "Připojeno"];

/**
 * "Průběh připojení": the four steps of connecting a profile. Finished steps turn green
 * with a green connector, the current one is terracotta.
 */
export function ConnectSteps({ current }: { current: number }) {
  return (
    <ol className="mt-[22px] flex h-[55px] items-center gap-[17px] rounded-[14px] border border-line bg-paper px-[21px]" aria-label="Průběh připojení">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <Fragment key={label}>
            {i > 0 && <li aria-hidden="true" className={clsx("h-px w-[217px] shrink-0", i <= current ? "bg-green" : "bg-line")} />}
            <li className="flex items-center gap-[17px]" aria-current={active ? "step" : undefined}>
              <span
                className={clsx(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-[14px] leading-[19px] font-bold tracking-[-0.01em]",
                  active ? "bg-primary text-on-primary" : done ? "bg-mint text-green" : "bg-bg text-muted",
                )}
              >
                {i + 1}
              </span>
              <span className={clsx("text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-nowrap", active ? "text-primary" : done ? "text-green" : "text-muted")}>
                {label}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
