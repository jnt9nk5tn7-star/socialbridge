"use client";

import clsx from "clsx";

/** "Časové měřítko": 44 px track, 4 px inset, 36 px segments with fixed widths from the design. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; width: number }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-11 items-center gap-[3px] rounded-[13px] bg-segment px-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            style={{ width: option.width }}
            className={clsx(
              "flex h-9 items-center justify-center rounded-[10px] text-[15px] leading-[21px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
              active ? "bg-segment-active font-bold text-on-hint" : "font-semibold text-segment-text hover:text-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
