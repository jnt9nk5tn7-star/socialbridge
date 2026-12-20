"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { Logo } from "@/components/brand/Logo";
import {
  CalendarIcon,
  ChartIcon,
  ChevronDownIcon,
  ImageIcon,
  MountainIcon,
  SlidersIcon,
  TickCircleIcon,
} from "@/components/icons";
import { ThemeToggle, useTheme } from "./ThemeToggle";

type Section = { href: string; label: string; width: number; Icon: ComponentType<{ size?: number }> };

// Widths of the "Pracovní plocha" items in the design.
const SECTIONS: Section[] = [
  { href: "/plan", label: "Plán", width: 104, Icon: CalendarIcon },
  { href: "/schvalovani", label: "Schvalování", width: 155, Icon: TickCircleIcon },
  { href: "/knihovna", label: "Knihovna", width: 134, Icon: ImageIcon },
  { href: "/vysledky", label: "Výsledky", width: 129, Icon: ChartIcon },
];

// A post opened from the plan keeps "Plán" highlighted, as in "Detail příspěvku / Kalendář".
const ALSO_ACTIVE: Record<string, string[]> = { "/plan": ["/prispevky"] };

function isActive(pathname: string | null, href: string) {
  if (pathname === null) return false;
  return [href, ...(ALSO_ACTIVE[href] ?? [])].some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

type AppNavProps = {
  workspace: { name: string };
  user: { name: string; initials: string };
};

/** Navigation with the current section highlighted. Reads the URL, so render it inside <Suspense>. */
export function AppNav(props: AppNavProps) {
  return <AppNavView {...props} pathname={usePathname()} />;
}

/**
 * The same bar without a highlighted section: the fallback while the URL is not known yet
 * (dynamic routes such as a post detail are prerendered without it).
 */
export function AppNavView({ workspace, user, pathname }: AppNavProps & { pathname: string | null }) {
  const theme = useTheme();
  const settingsActive = isActive(pathname, "/nastaveni");

  return (
    <header className="sticky top-0 z-30 bg-nav transition-colors duration-[var(--theme-transition)]">
      <div className="mx-auto flex h-[77px] max-w-[1440px] items-center px-[46px]">
        <Link href="/plan" aria-label="Social Bridge – Plán" className="rounded-[10px] focus-visible:outline-2 focus-visible:outline-primary">
          <Logo />
        </Link>

        <span aria-hidden="true" className="ml-[23px] h-[30px] w-px bg-nav-divider" />

        {/* Workspace switcher ("Profil / Sever" + "Přepnout pracovní prostor"): opens "P01 / Pracovní prostory". */}
        <Link
          href="/prostory"
          className="relative ml-[11px] flex h-11 w-[115px] shrink-0 items-center rounded-[10px] transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-primary"
          aria-label={`Pracovní prostor ${workspace.name}, přepnout`}
        >
          <span className="ml-[5px] flex w-[105px] items-center justify-center gap-[10px]">
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-brand-tile text-[#ffb975]">
              <MountainIcon size={20} />
            </span>
            <span className="text-[18px] leading-[25px] font-bold tracking-[-0.014em] text-ink">{workspace.name}</span>
          </span>
          <ChevronDownIcon size={13} className="absolute top-[15.5px] left-[101px] text-ink" />
        </Link>

        {theme === "light" && <ThemeToggle className="ml-[2px]" />}

        <nav aria-label="Hlavní navigace" className={clsx("flex h-11 items-center gap-[5px]", theme === "light" ? "ml-[7px]" : "ml-[18px]")}>
          {SECTIONS.map(({ href, label, width, Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                style={{ width }}
                className={clsx(
                  "flex h-[42px] items-center justify-center gap-2 rounded-[12px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
                  active ? "bg-hint text-on-hint" : "text-nav-text hover:bg-hint/60",
                )}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/nastaveni"
          aria-current={settingsActive ? "page" : undefined}
          className={clsx(
            "flex h-[42px] w-[143px] shrink-0 items-center justify-center gap-[9px] rounded-[11px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
            theme === "light" ? "ml-[65px]" : "ml-[11px]",
            settingsActive ? "bg-hint text-on-hint" : "text-nav-text hover:bg-hint/60",
          )}
        >
          <SlidersIcon size={18} />
          Nastavení
        </Link>

        {theme === "dark" && <ThemeToggle className="ml-[10px]" />}

        <div className="ml-auto flex h-11 items-center justify-end gap-3">
          <span className="text-[14px] leading-[19px] font-semibold tracking-[-0.004em] whitespace-nowrap text-ink">{user.name}</span>
          <span className="flex size-9 items-center justify-center rounded-full bg-avatar text-[13px] leading-[18px] font-bold tracking-[-0.004em] text-on-avatar">
            {user.initials}
          </span>
        </div>
      </div>
      <div aria-hidden="true" className="h-px bg-line" />
    </header>
  );
}
