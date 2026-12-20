"use client";

import clsx from "clsx";
import { useTheme } from "@/components/layout/ThemeToggle";
import { applyTheme } from "@/lib/theme";

let switching: ReturnType<typeof setTimeout> | undefined;

/** Applies the theme and lets the website's colours fade for 320 ms (Figma 38:3744, "Změna vzhledu"). */
function switchTheme(theme: "light" | "dark") {
  const root = document.documentElement;
  root.classList.add("web-theme-switching");
  clearTimeout(switching);
  applyTheme(theme);
  switching = setTimeout(() => root.classList.remove("web-theme-switching"), 340);
}

/**
 * "Vzhled / den a noc" from the website: a pill that says "Noc" with a crescent
 * by day and "Den" with an apricot sun at night.
 */
export function ThemePill({ size = "lg", className }: { size?: "lg" | "sm"; className?: string }) {
  const theme = useTheme();
  const dark = theme === "dark";
  const lg = size === "lg";
  return (
    <button
      type="button"
      onClick={() => switchTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Přepnout na světlý režim" : "Přepnout na tmavý režim"}
      className={clsx(
        "inline-flex shrink-0 items-center justify-center border border-web-pill-border bg-web-raised font-bold tracking-[-0.011em] text-web-pill-text transition-colors duration-200 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        lg ? "h-[38px] w-[76px] gap-[7px] rounded-[19px] text-[14px] leading-[18px]" : "h-8 w-[51px] gap-[5px] rounded-2xl text-[12px] leading-4",
        className,
      )}
    >
      <span aria-hidden="true" className={clsx("relative shrink-0", lg ? "size-3" : "size-[10px]")}>
        {dark ? (
          <span className="absolute inset-0 rounded-full bg-web-pill-dot" />
        ) : (
          <>
            <span className="absolute inset-0 rounded-full bg-web-pill-dot" />
            <span className="absolute -top-[2px] left-[35%] size-[80%] rounded-full bg-web-raised" />
          </>
        )}
      </span>
      {dark ? "Den" : "Noc"}
    </button>
  );
}
