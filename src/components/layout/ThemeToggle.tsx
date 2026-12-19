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

/**
 * Light mode shows the small "Noc" pill next to the workspace,
 * dark mode shows the "Světlý režim" button next to Nastavení (both from the prototype).
 */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();

  if (theme === "light") {
    return (
      <button
        type="button"
        onClick={() => applyTheme("dark")}
        aria-label="Přepnout na tmavý režim"
        className={clsx(
          "flex h-8 w-[49px] shrink-0 items-center justify-center gap-1 rounded-[17px] border border-[#e5dbd4] bg-[#fff9f4] text-[12px] font-bold text-[#4a362e] transition-colors duration-200 hover:bg-[#fcede4] focus-visible:outline-2 focus-visible:outline-primary",
          className,
        )}
      >
        <span aria-hidden="true" className="size-[9px] rounded-full bg-[#4a362e]" />
        Noc
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => applyTheme("light")}
      className={clsx(
        "flex h-[38px] w-[123px] shrink-0 items-center justify-center rounded-[11px] border border-[#584b42] bg-[#302a26] text-[14px] leading-5 font-semibold text-[#ffba94] transition-colors duration-200 hover:bg-[#3a322d] focus-visible:outline-2 focus-visible:outline-primary",
        className,
      )}
    >
      Světlý režim
    </button>
  );
}
