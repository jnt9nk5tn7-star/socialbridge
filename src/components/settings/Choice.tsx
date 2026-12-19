"use client";

import clsx from "clsx";

/**
 * A row of equal options on a 52 px well ("role", "scope"): 44 px options, the chosen one
 * on paper with a 1 px border ("Vybráno").
 */
export function Choice<T extends string>({
  options,
  value,
  onChange,
  label,
  small,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** 50 px well with 42 px options ("deadline", "remind"). */
  small?: boolean;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={clsx("flex items-center gap-[3px] rounded-[12px] bg-well px-1", small ? "h-[50px]" : "h-[52px]", className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={clsx(
              "flex flex-1 items-center justify-center rounded-[9px] border text-[14px] leading-[19px] font-semibold tracking-[-0.01em] whitespace-nowrap text-text transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
              small ? "h-[42px]" : "h-11",
              active ? "border-[var(--choice-border)] bg-paper" : "border-transparent hover:text-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** 47 × 28 switch ("Zapnuto" terracotta, "Vypnuto" grey) with a 22 px knob. */
export function Toggle({ checked, onChange, label, className }: { checked: boolean; onChange: (checked: boolean) => void; label: string; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx(
        "h-7 w-[47px] shrink-0 rounded-[14px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        checked ? "bg-primary" : "bg-[var(--toggle-off)]",
        className ?? "relative",
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "absolute top-[3px] size-[22px] rounded-full bg-paper transition-[left] duration-200",
          checked ? "left-[22px]" : "left-[3px]",
        )}
      />
    </button>
  );
}
