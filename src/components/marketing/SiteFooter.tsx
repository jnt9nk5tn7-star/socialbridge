import clsx from "clsx";
import Link from "next/link";
import { Arrow } from "./primitives";
import { WebLogo } from "./WebLogo";

const link =
  "group flex h-[42px] items-center text-[16px] leading-5 font-semibold tracking-[-0.011em] text-web-body transition-colors duration-200 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary rounded-md";

const COLUMNS = [
  {
    title: "Produkt",
    links: [
      { href: "/#jak-funguje", label: "Jak funguje" },
      { href: "/#pro-koho", label: "Pro koho" },
      { href: "/ukazka", label: "Ukázka produktu" },
    ],
  },
  {
    title: "Předplatné",
    links: [
      { href: "/#predplatne", label: "Roční předplatné" },
      { href: "/poptavka", label: "Získat nabídku" },
      { href: "/#otazky", label: "Časté otázky" },
    ],
  },
  {
    title: "Účet",
    links: [
      { href: "/prihlaseni", label: "Přihlásit se" },
      { href: "/registrace", label: "Registrace" },
    ],
  },
];

function BackToTop({ label, className }: { label: string; className?: string }) {
  return (
    <a href="#top" className={clsx(link, "gap-[14px]", className)}>
      <span className="web-underline">{label}</span>
      <Arrow direction="up" className="size-4" />
    </a>
  );
}

/** "Zápatí" (desktop 294 px) and the mobile footer (270 px). */
export function SiteFooter() {
  return (
    <footer className="bg-web-bg">
      {/* desktop */}
      <div className="relative mx-auto hidden h-[294px] w-[1240px] xl:block">
        <WebLogo className="absolute top-[51px] left-[-2px] h-[47px]" />
        <p className="absolute top-[112px] left-0 text-[16px] leading-5 font-medium tracking-[-0.011em] text-muted">
          Plánování a analytika sociálních sítí
        </p>
        {COLUMNS.map((col, i) => (
          <div key={col.title} className="absolute top-[55px] w-[211px]" style={{ left: 514 + i * 258 }}>
            <p className="text-[18px] leading-[23px] font-bold tracking-[-0.011em] text-ink">{col.title}</p>
            <ul className="mt-3">
              {col.links.map((l) => (
                <li key={l.href} className="-mt-[6px] first:mt-0">
                  <Link href={l.href} className={link}>
                    <span className="web-underline">{l.label}</span>
                  </Link>
                </li>
              ))}
              {col.title === "Účet" && (
                <li className="-mt-[6px]">
                  <BackToTop label="Zpět nahoru" />
                </li>
              )}
            </ul>
          </div>
        ))}
        <div className="absolute top-[226px] left-0 h-px w-full bg-line" />
        <p className="absolute top-[250px] left-0 text-[14px] leading-[18px] font-medium tracking-[-0.011em] text-muted">
          © 2026 Social Bridge
        </p>
        <p className="absolute top-[250px] left-[1101px] text-[14px] leading-[18px] font-medium tracking-[-0.011em] whitespace-pre text-muted">
          {"Čeština    /    Česko"}
        </p>
      </div>

      {/* mobile */}
      <div className="mx-auto max-w-[480px] px-6 pt-[18px] pb-8 xl:hidden">
        <div className="flex items-center justify-between">
          <WebLogo width={145} className="mt-[5px] -ml-px" />
          <BackToTop label="Nahoru" className="px-[21px] -mr-[20px]" />
        </div>
        <div className="mt-6 h-px bg-line" />
        <ul className="mt-[17px] grid grid-cols-2 gap-x-4 gap-y-[6px]">
          {[
            { href: "/#jak-funguje", label: "Jak funguje" },
            { href: "/#pro-koho", label: "Pro koho" },
            { href: "/#predplatne", label: "Předplatné" },
            { href: "/#otazky", label: "Otázky" },
          ].map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={clsx(link, "text-ink")}>
                <span className="web-underline">{l.label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-[22px] text-[14px] leading-[18px] font-medium tracking-[-0.011em] text-muted">© 2026 Social Bridge</p>
      </div>
    </footer>
  );
}
