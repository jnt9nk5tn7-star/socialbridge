import clsx from "clsx";
import { Clock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarIcon } from "@/components/icons";
import { Arrow } from "@/components/marketing/primitives";
import { ThemePill } from "@/components/marketing/ThemePill";
import { WebLogo } from "@/components/marketing/WebLogo";
import { NetworkBadge } from "@/components/ui/NetworkBadge";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function BackToWeb({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={clsx(
        "inline-flex h-11 items-center justify-center gap-2 rounded-[11px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-muted transition-colors duration-200 hover:text-primary",
        focus,
        className,
      )}
    >
      <Arrow direction="left" className="size-[17px]" />
      <span className="web-underline">Zpět na web</span>
    </Link>
  );
}

/** Photo panel "Sever Outdoor / Ukázka plánování" on the right of every desktop sign-in screen. */
function PhotoPanel() {
  return (
    <aside
      aria-label="Ukázka kalendáře"
      className="relative h-full min-h-[910px] w-[656px] shrink-0 overflow-hidden rounded-[31px]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static demo photo */}
      <img src="/demo/ledovec.png" alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-linear-to-b from-[#21140f8c] via-[#21140f08] to-[#21140f47]" />
      <p className="absolute top-[49px] left-11 flex h-[38px] items-center gap-[10px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] whitespace-pre text-white">
        <CalendarIcon size={20} />
        {"Sever Outdoor    /    Ukázka kalendáře"}
      </p>
      <p className="absolute top-[122px] left-[41px] w-[577px] text-[64px] leading-[67px] font-bold tracking-[-0.038em] text-white">
        Každá síť má
        <br />
        svůj čas.
      </p>
      <Link
        href="/ukazka/terminy"
        className={clsx(
          "absolute bottom-[40px] left-10 block h-[311px] w-[576px] rounded-[22px] bg-paper transition-[transform,translate,box-shadow] duration-[240ms] ease-out hover:-translate-y-[9px] hover:shadow-web-lift-card motion-reduce:hover:translate-y-0",
          focus,
        )}
      >
        <span className="absolute top-6 left-[25px] text-[24px] leading-[33px] font-bold tracking-[-0.023em] text-ink">
          Noc pod hvězdami
        </span>
        <span className="absolute top-[65px] left-[26px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
          {"Pátek 18. prosince    /    Praha"}
        </span>
        <span className="absolute top-[27px] left-[465px] flex h-[29px] items-center gap-[7px] rounded-[9px] bg-hint px-[10px] text-[13px] leading-[18px] font-bold tracking-[-0.005em] text-primary">
          <Clock aria-hidden="true" className="size-[14px]" strokeWidth={1.8} />V plánu
        </span>
        <Arrow direction="up-right" className="absolute top-[74px] left-[530px] size-4 text-primary" />
        <span className="absolute top-[109px] left-[25px] h-px w-[526px] bg-line" />
        {(
          [
            { network: "linkedin", name: "LinkedIn", format: "Fotografie   /   4∶5", time: "08:15", top: 124 },
            { network: "instagram", name: "Instagram", format: "Reel   /   9∶16", time: "18:30", top: 201 },
          ] as const
        ).map((row) => (
          <span key={row.network} className="absolute left-6 flex h-[65px] w-[528px] items-center gap-[13px]" style={{ top: row.top }}>
            <NetworkBadge network={row.network} size={32} />
            <span className="flex w-[367px] flex-col gap-[2px] tracking-[-0.01em]">
              <span className="text-[17px] leading-[23px] font-bold text-ink">{row.name}</span>
              <span className="text-[14px] leading-[19px] font-medium whitespace-pre text-muted">{row.format}</span>
            </span>
            <span className="text-[23px] leading-8 font-bold tracking-[-0.023em] text-ink">{row.time}</span>
          </span>
        ))}
      </Link>
    </aside>
  );
}

function TourPrompt({ className }: { className?: string }) {
  return (
    <p className={clsx("flex h-[39px] flex-wrap items-center gap-x-2 text-[15px] leading-[21px] tracking-[-0.01em]", className)}>
      <span className="hidden font-medium text-muted min-[400px]:inline">Chcete se nejdřív rozhlédnout?</span>
      <Link href="/ukazka" className={clsx("inline-flex items-center gap-2 rounded-md font-bold text-primary hover:underline", focus)}>
        Prohlédnout ukázku
        <Arrow className="size-[17px]" />
      </Link>
    </p>
  );
}

/**
 * Frame of every sign-in screen: logo, day/night pill and "Zpět na web"
 * on top, the form bottom-aligned above the tour prompt, the photo panel
 * on the right (from 1280 px, where the 1440 frame is scaled to the window, see src/lib/fit.ts).
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh/var(--z,1))] w-full max-w-[1440px] bg-bg">
      <div className="flex min-w-0 flex-1 flex-col xl:w-[759px] xl:flex-none">
        {/* desktop header */}
        <div className="relative hidden h-[92px] shrink-0 xl:block">
          <WebLogo width={189.66} className="absolute top-11 left-[60px] h-12" />
          <ThemePill className="absolute top-12 left-[357px]" />
          <BackToWeb className="absolute top-[45px] left-[559px] w-[144px]" />
        </div>
        {/* mobile header */}
        <div className="flex h-[68px] shrink-0 items-end px-6 xl:hidden">
          <div className="mx-auto flex w-full max-w-[342px] items-center">
            <WebLogo width={155.5} className="h-10" />
            <ThemePill size="sm" className="ml-2" />
            <BackToWeb className="ml-auto px-1 text-[14px]" />
          </div>
        </div>

        <main className="flex flex-1 flex-col justify-end px-6 pt-10 pb-5 xl:px-0 xl:pt-12 xl:pb-4 xl:pl-[137px]">
          <div className="mx-auto w-full max-w-[342px] xl:mx-0 xl:w-[490px] xl:max-w-none">{children}</div>
        </main>

        <div className="shrink-0 px-6 pb-6 xl:px-0 xl:pb-[45px] xl:pl-[61px]">
          <div className="mx-auto max-w-[342px] border-t border-line pt-4 xl:mx-0 xl:w-[638px] xl:max-w-none xl:pt-[22px]">
            <TourPrompt className="justify-center text-[14px] xl:justify-start xl:text-[15px]" />
          </div>
        </div>
      </div>
      <div className="hidden py-[25px] pr-[25px] xl:block">
        <div className="sticky top-[25px] h-[calc((100dvh-50px)/var(--z,1))] min-h-[910px]">
          <PhotoPanel />
        </div>
      </div>
    </div>
  );
}
