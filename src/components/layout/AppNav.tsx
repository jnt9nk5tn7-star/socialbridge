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
import { ThemeToggle } from "./ThemeToggle";

type Section = { href: string; label: string; width: number; Icon: ComponentType<{ size?: number }> };

// Widths of the "Pracovní plocha" items in the design.
export const SECTIONS: Section[] = [
  { href: "/plan", label: "Plán", width: 104, Icon: CalendarIcon },
  { href: "/schvalovani", label: "Schvalování", width: 155, Icon: TickCircleIcon },
  { href: "/knihovna", label: "Knihovna", width: 134, Icon: ImageIcon },
  { href: "/vysledky", label: "Výsledky", width: 129, Icon: ChartIcon },
];

// A post opened from the plan keeps "Plán" highlighted, as in "Detail příspěvku / Kalendář".
const ALSO_ACTIVE: Record<string, string[]> = { "/plan": ["/prispevky"] };

export function isActive(pathname: string | null, href: string) {
  if (pathname === null) return false;
  return [href, ...(ALSO_ACTIVE[href] ?? [])].some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

export type AppNavProps = {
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
  const settingsActive = isActive(pathname, "/nastaveni");

  return (
    <header className="sticky top-0 z-30 bg-nav max-md:hidden transition-colors duration-[var(--theme-transition)]">
      <div className="flex h-[77px] items-center px-12">
        <Link href="/plan" aria-label="Social Bridge – Plán" className="rounded-[10px] focus-visible:outline-2 focus-visible:outline-primary">
          <Logo />
        </Link>

        <span aria-hidden="true" className="ml-[23px] h-[30px] w-px bg-nav-divider" />

        {/* Workspace switcher ("Profil / Sever" + "Přepnout pracovní prostor"): opens "P01 / Pracovní prostory". */}
        <Link
          href="/prostory"
          className="ml-[11px] flex h-11 max-w-[220px] min-w-0 shrink-0 items-center gap-[10px] rounded-[10px] pr-2 pl-[5px] transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-primary"
          aria-label={`Pracovní prostor ${workspace.name}, přepnout`}
          title={workspace.name}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-brand-tile text-[#ffb975]">
            <MountainIcon size={20} />
          </span>
          <span className="min-w-0 truncate text-[18px] leading-[25px] font-bold tracking-[-0.014em] text-ink">{workspace.name}</span>
          <ChevronDownIcon size={13} className="shrink-0 text-ink" />
        </Link>

        <nav aria-label="Hlavní navigace" className="ml-[18px] flex h-11 items-center gap-[5px]">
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
            "ml-[11px]",
            settingsActive ? "bg-hint text-on-hint" : "text-nav-text hover:bg-hint/60",
          )}
        >
          <SlidersIcon size={18} />
          Nastavení
        </Link>

        <ThemeToggle className="ml-[10px]" />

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
