"use client";

import clsx from "clsx";
import { useSyncExternalStore } from "react";
import { applyTheme, readTheme, type Theme } from "@/lib/theme";

function subscribe(onChange: () => void) {
  window.addEventListener("sb-theme-change", onChange);
  return () => window.removeEventListener("sb-theme-change", onChange);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, readTheme, () => "light");
}

/** Last item of the menu: switches between the light and the dark mode. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const next = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      onClick={() => applyTheme(next)}
      className={clsx(
        "flex h-[38px] shrink-0 items-center justify-center gap-2 rounded-[11px] border px-3 text-[14px] leading-5 font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
        theme === "light"
          ? "border-[#e5dbd4] bg-[#fff9f4] text-[#4a362e] hover:bg-[#fcede4]"
          : "border-[#584b42] bg-[#302a26] text-[#ffba94] hover:bg-[#3a322d]",
        className,
      )}
    >
      <span aria-hidden="true" className={clsx("size-[9px] rounded-full", theme === "light" ? "bg-[#4a362e]" : "bg-[#ffba94]")} />
      {theme === "light" ? "Tmavý režim" : "Světlý režim"}
    </button>
  );
}
