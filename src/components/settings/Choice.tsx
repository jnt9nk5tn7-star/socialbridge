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
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={clsx("flex h-[52px] items-center gap-[3px] rounded-[12px] bg-well px-1", className)}>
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
              "flex h-11 flex-1 items-center justify-center rounded-[9px] border text-[14px] leading-[19px] font-semibold tracking-[-0.01em] whitespace-nowrap text-text transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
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
