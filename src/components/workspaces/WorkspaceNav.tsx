import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ArrowLeftIcon, LayersIcon } from "@/components/icons";
import { FOCUS } from "@/components/settings/parts";
import { WORKSPACES } from "./parts";

/**
 * "Prostory / Lišta • Den": the workspace overview has its own bar — logo, the active
 * "Pracovní prostory" pill, a way back to the current workspace's calendar and the user.
 */
export function WorkspaceNav({ user, current }: { user: { name: string; initials: string }; current: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-nav transition-colors duration-[var(--theme-transition)]">
      <div className="mx-auto flex h-[77px] max-w-[1440px] items-center px-[46px]">
        <Link href="/plan" aria-label="Social Bridge – Plán" className={`rounded-[10px] ${FOCUS}`}>
          <Logo />
        </Link>
        <Link
          href={WORKSPACES}
          aria-current="page"
          className={`ml-[44px] flex h-[42px] w-[222px] items-center gap-[10px] rounded-[12px] bg-hint px-[15px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] whitespace-nowrap text-primary ${FOCUS}`}
        >
          <LayersIcon size={20} />
          Pracovní prostory
        </Link>
        <Link
          href="/plan"
          className={`ml-auto flex h-[42px] w-[215px] items-center gap-2 rounded-[10px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] whitespace-nowrap text-text transition-colors duration-200 hover:text-primary ${FOCUS}`}
        >
          <ArrowLeftIcon size={18} />
          Kalendář {current}
        </Link>
        <div className="ml-[9px] flex h-11 w-[180px] items-center justify-end gap-3">
          <span className="text-[14px] leading-[19px] font-semibold tracking-[-0.004em] whitespace-nowrap text-ink">{user.name}</span>
          <span className="flex size-9 items-center justify-center rounded-full bg-avatar text-[13px] leading-[18px] font-bold tracking-[-0.004em] text-on-avatar">
            {user.initials}
          </span>
        </div>
      </div>
    </header>
  );
}
