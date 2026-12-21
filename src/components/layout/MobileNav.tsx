"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/brand/Logo";
import { ChevronDownIcon, SlidersIcon } from "@/components/icons";
import { isActive, SECTIONS, type AppNavProps } from "./AppNav";
import { ThemeToggle } from "./ThemeToggle";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const TABS = [...SECTIONS, { href: "/nastaveni", label: "Nastavení", width: 0, Icon: SlidersIcon }];

/** Navigation on phones: reads the URL, so render it inside <Suspense>. */
export function MobileNav(props: AppNavProps) {
  return <MobileNavView {...props} pathname={usePathname()} />;
}

/**
 * Phone navigation (below 768 px, where the desktop frame would be shrunk to a third): a top bar
 * with the workspace and the user, and the sections as a tab bar at the bottom within thumb reach.
 * Laid out at real size inside `.fit-reset`; the desktop bar is hidden there.
 */
export function MobileNavView({ workspace, user, pathname }: AppNavProps & { pathname: string | null }) {
  return (
    <div className="fit-reset sticky top-0 z-30 md:hidden">
      <header className="border-b border-line bg-nav transition-colors duration-[var(--theme-transition)]">
        <div className="flex h-14 items-center gap-2 px-4">
          <Link href="/plan" aria-label="Social Bridge – Plán" className={clsx("shrink-0 rounded-[8px]", FOCUS)}>
            <LogoMark className="h-[22px] w-auto" />
          </Link>
          <Link
            href="/prostory"
            aria-label={`Pracovní prostor ${workspace.name}, přepnout`}
            className={clsx("ml-1 flex h-10 min-w-0 items-center gap-[6px] rounded-[10px] px-2 transition-colors duration-200 hover:bg-hint", FOCUS)}
          >
            <span className="min-w-0 truncate text-[16px] leading-[22px] font-bold tracking-[-0.014em] text-ink">{workspace.name}</span>
            <ChevronDownIcon size={12} className="shrink-0 text-ink" />
          </Link>
          <ThemeToggle className="ml-auto h-8 px-[10px] text-[12px]" />
          <span
            title={user.name}
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-avatar text-[12px] leading-4 font-bold text-on-avatar"
          >
            {user.initials}
          </span>
        </div>
      </header>

      <nav
        aria-label="Hlavní navigace"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-nav pb-[env(safe-area-inset-bottom)] transition-colors duration-[var(--theme-transition)]"
      >
        <ul className="mx-auto grid h-16 max-w-[560px] grid-cols-5">
          {TABS.map(({ href, label, Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href} className="flex">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex flex-1 flex-col items-center justify-center gap-[3px] text-[11px] leading-[14px] font-semibold tracking-[-0.004em] transition-colors duration-200",
                    active ? "text-primary" : "text-nav-text",
                    FOCUS,
                  )}
                >
                  <span className={clsx("flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200", active && "bg-hint")}>
                    <Icon size={19} />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
