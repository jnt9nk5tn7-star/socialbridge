"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Arrow, Eyebrow, WebButton } from "./primitives";
import { ThemePill } from "./ThemePill";
import { WebLogo } from "./WebLogo";

const focus = "rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const navText = "text-[16px] leading-5 font-semibold tracking-[-0.011em] text-ink whitespace-nowrap hover:text-primary transition-colors duration-200";

const SECTIONS = [
  { href: "/#jak-funguje", label: "Jak funguje" },
  { href: "/#pro-koho", label: "Pro koho" },
  { href: "/#predplatne", label: "Předplatné" },
  { href: "/#otazky", label: "Otázky" },
];

const MENU = [
  { href: "/", label: "Úvod" },
  { href: "/ukazka", label: "Ukázka produktu" },
  { href: "/ukazka/terminy", label: "Doporučené časy" },
  { href: "/ukazka/schvaleni", label: "Schvalování" },
  { href: "/ukazka/vysledky", label: "Výsledky kampaně" },
];

/**
 * Website header. "home" is the landing page bar (01 / Úvodní stránka),
 * "tour" the product tour bar with "Zpět na web" (02–06).
 * Below 1280 px the mobile bar (M01) with the full-screen menu (M02) takes over.
 */
export function SiteNav({ variant = "home" }: { variant?: "home" | "tour" | "inquiry" }) {
  if (variant === "inquiry") {
    return (
      <header className="relative z-30 border-b border-line bg-paper">
        <InquiryBar />
        <MobileBar inquiry />
      </header>
    );
  }
  return (
    <header className="relative z-30 bg-web-bg">
      <DesktopBar variant={variant} />
      <MobileBar />
    </header>
  );
}

const inquiryLink =
  "flex h-[45px] shrink-0 items-center justify-center rounded-[11px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-text whitespace-nowrap transition-colors duration-200 hover:text-primary";

/** Header of the inquiry (20–23): logo, theme pill in the middle, tour and sign-in links. */
function InquiryBar() {
  return (
    <div className="mx-auto hidden h-[88px] w-[1293px] translate-x-[2.5px] items-center xl:flex">
      <WebLogo width={174} />
      <ThemePill className="ml-[450px]" />
      <Link href="/ukazka" className={clsx(inquiryLink, focus, "ml-[146px] w-[184px]")}>
        <span className="web-underline">Prohlídka systému</span>
      </Link>
      <Link href="/prihlaseni" className={clsx(inquiryLink, focus, "ml-[11px] w-[118px]")}>
        <span className="web-underline">Přihlásit se</span>
      </Link>
      <Link href="/registrace" className={clsx(inquiryLink, focus, "ml-[11px] w-[123px] border border-line bg-paper hover:border-primary")}>
        Registrace
      </Link>
    </div>
  );
}

function DesktopBar({ variant }: { variant: "home" | "tour" }) {
  return (
    <div className="mx-auto hidden h-[88px] max-w-[1288px] items-center xl:flex">
      <WebLogo width={182} />
      {variant === "home" ? (
        <nav aria-label="Sekce webu" className="ml-[78px] flex items-center gap-[44px] min-[1440px]:gap-[57px]">
          {SECTIONS.map((s) => (
            <Link key={s.href} href={s.href} className={clsx(navText, focus, "web-underline")}>
              {s.label}
            </Link>
          ))}
        </nav>
      ) : (
        <div className="ml-[149px] w-[433px]">
          <Link href="/" className={clsx(navText, focus, "inline-flex items-center gap-[10px] pl-[12px]")}>
            <Arrow direction="left" className="size-[17px]" />
            <span className="web-underline">Zpět na web</span>
          </Link>
        </div>
      )}
      <ThemePill className={variant === "home" ? "ml-[45px]" : undefined} />
      {variant === "home" && (
        <Link href="/registrace" className={clsx(navText, focus, "web-underline ml-[22px]")}>
          Registrace
        </Link>
      )}
      <Link href="/prihlaseni" className={clsx(navText, focus, "web-underline", variant === "home" ? "ml-[36px]" : "ml-auto")}>
        Přihlásit se
      </Link>
      <WebButton
        href="/poptavka"
        arrow
        className={clsx(
          "h-12 w-[184px] rounded-[14px] text-[16px] leading-5",
          variant === "home" ? "ml-auto" : "ml-[44px]",
        )}
      >
        Získat nabídku
      </WebButton>
    </div>
  );
}

function MobileBar({ inquiry = false }: { inquiry?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the menu after navigation (hash links stay on the same path).
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("hashchange", close);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("hashchange", close);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="xl:hidden">
      <MobileTopRow>
        {inquiry ? (
          <Link href="/" className={clsx(focus, "ml-auto flex h-11 w-[66px] items-center justify-center text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-text")}>
            Zpět
          </Link>
        ) : (
          <Link href="/prihlaseni" className={clsx(focus, "ml-auto px-[13px] py-3 text-[14px] leading-[18px] font-semibold tracking-[-0.011em] text-ink")}>
            Přihlásit se
          </Link>
        )}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="web-menu"
          aria-label="Otevřít menu"
          className={clsx(focus, "ml-[5px] flex size-[42px] flex-col items-center justify-center gap-[5px] rounded-[13px] border border-line bg-web-raised")}
        >
          <span className="h-[2px] w-[18px] rounded-full bg-ink" />
          <span className="h-[2px] w-[18px] rounded-full bg-ink" />
          <span className="h-[2px] w-[18px] rounded-full bg-ink" />
        </button>
      </MobileTopRow>

      {open && (
        <div id="web-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 overflow-y-auto bg-web-bg">
          <div className="mx-auto max-w-[480px]">
            <MobileTopRow>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Zavřít menu"
                autoFocus
                className={clsx(focus, "ml-auto flex size-[42px] items-center justify-center rounded-[13px] border border-line bg-web-raised text-[27px] leading-[34px] font-medium text-ink")}
              >
                ×
              </button>
            </MobileTopRow>
            <div className="mx-[21px] h-px bg-line" />
            <nav aria-label="Hlavní" className="mx-[23px] mt-[20px]">
              {MENU.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className="flex h-20 items-center justify-between border-b border-line text-[24px] leading-[30px] font-bold tracking-[-0.028em] text-ink focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {item.label}
                  <Arrow className="mr-[9px] size-[19px] text-primary" />
                </Link>
              ))}
            </nav>
            <div className="mx-[23px] pb-10">
              <Eyebrow className="mt-[43px]">Roční předplatné</Eyebrow>
              <p className="mt-[13px] text-[25px] leading-8 font-bold tracking-[-0.028em] text-ink">Cena na vyžádání</p>
              <WebButton href="/poptavka" arrow className="mt-[25px] h-14 w-full rounded-2xl text-[16px] leading-5">
                Získat nabídku
              </WebButton>
              <WebButton href="/registrace" variant="outline" className="mt-3 h-[53px] w-full rounded-[15px] text-[16px] leading-5">
                Vytvořit účet
              </WebButton>
              <Link href="/prihlaseni" className={clsx(focus, "mx-auto mt-[17px] flex h-[42px] w-[220px] items-center justify-center text-[16px] leading-5 font-semibold tracking-[-0.011em] text-ink")}>
                Přihlásit se
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MobileTopRow({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex h-[72px] max-w-[480px] items-center pr-[21px] pl-5">
      <WebLogo width={141} />
      <ThemePill size="sm" className="ml-2" />
      {children}
    </div>
  );
}
