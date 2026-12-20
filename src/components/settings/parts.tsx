import clsx from "clsx";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Tone } from "@/lib/domain-settings";
import { BackIcon } from "./icons";

export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Background + foreground of a tone (initials circles, icon tiles, chips). */
export const TONE: Record<Tone, string> = {
  espresso: "bg-avatar text-on-avatar",
  lilac: "bg-lilac text-purple",
  mint: "bg-mint text-green",
  sand: "bg-sand text-amber",
  hint: "bg-hint text-primary",
};

export const SETTINGS_TABS = [
  { key: "prehled", label: "Přehled", href: "/nastaveni" },
  { key: "uzivatele", label: "Uživatelé", href: "/nastaveni/uzivatele" },
  { key: "site", label: "Sociální sítě", href: "/nastaveni/site" },
  { key: "profil", label: "Profil značky", href: "/nastaveni/profil-znacky" },
  { key: "publikovani", label: "Publikování", href: "/nastaveni/publikovani" },
  { key: "upozorneni", label: "Upozornění", href: "/nastaveni/upozorneni" },
  { key: "prostory", label: "Pracovní prostory", href: "/prostory" },
] as const;

export type SettingsTab = (typeof SETTINGS_TABS)[number]["key"];

/**
 * Title block of a settings page: optional back button (42 × 43), 33 px title, 15 px muted
 * path line, and actions on the right.
 */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
  actionsTop = 10,
}: {
  title: string;
  subtitle: ReactNode;
  back?: string;
  actions?: ReactNode;
  actionsTop?: number;
}) {
  return (
    <div className="relative mt-[25px] flex min-h-[71px] items-start">
      {back && (
        <Link
          href={back}
          aria-label="Zpět"
          className={clsx(
            "mt-[11px] mr-4 flex h-[43px] w-[42px] shrink-0 items-center justify-center rounded-[11px] border border-line bg-paper text-ink transition-colors duration-200 hover:bg-hint",
            FOCUS,
          )}
        >
          <BackIcon />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="text-[33px] leading-[45px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">{title}</h1>
        <p className="mt-[5px] pl-px text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-[13px]" style={{ marginTop: actionsTop }}>
          {actions}
        </div>
      )}
    </div>
  );
}

/** "Sekce nastavení": 16 px tabs, 33 px apart, with a 3 px terracotta underline. */
export function SettingsTabs({ active }: { active: SettingsTab }) {
  return (
    <nav aria-label="Sekce nastavení" className="mt-[22px] border-b border-line">
      <ul className="flex h-[46px] items-center gap-[33px]">
        {SETTINGS_TABS.map((tab) => {
          const current = tab.key === active;
          return (
            <li key={tab.key} className="relative h-full">
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={clsx(
                  "flex h-full items-center px-[2px] text-[16px] leading-[22px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-200",
                  current ? "font-bold text-primary" : "font-semibold text-text hover:text-primary",
                  FOCUS,
                )}
              >
                {tab.label}
              </Link>
              {current && <span aria-hidden="true" className="absolute top-[43px] left-0 h-[3px] w-full rounded-[1.5px] bg-primary" />}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export type ButtonTone = "primary" | "outline" | "outline-bold" | "ghost" | "plain" | "soft" | "danger" | "danger-soft";

const BUTTON_TONE: Record<ButtonTone, string> = {
  primary: "bg-primary font-bold text-on-primary hover:brightness-[1.06]",
  outline: "border border-line bg-paper font-semibold text-ink hover:bg-hint",
  /** "Obnovit přístup" on the renewal banners: bold text colour label. */
  "outline-bold": "border border-line bg-paper font-bold text-text hover:bg-hint",
  ghost: "font-semibold text-primary hover:bg-hint",
  /** Text-only bold button ("←   Změnit profil"). */
  plain: "font-bold text-text hover:bg-hint",
  soft: "bg-hint font-semibold text-primary hover:brightness-[0.97]",
  danger: "bg-[var(--state-changes-fg)] font-semibold text-on-primary hover:brightness-[1.06]",
  "danger-soft": "bg-[var(--state-changes-bg)] font-semibold text-[var(--state-changes-fg)] hover:brightness-[0.97]",
};

/** 11 px radius button with a 17 px icon and a 15 px label ("Pozvat uživatele", "Upravit"). */
export function Btn({
  href,
  tone,
  icon,
  height = 44,
  width,
  className,
  style,
  children,
  type = "button",
  onClick,
  native,
}: {
  href?: string;
  tone: ButtonTone;
  icon?: ReactNode;
  height?: number;
  width?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  type?: "button" | "submit";
  onClick?: () => void;
  /** A plain link (API routes such as a network's sign-in, which client navigation cannot open). */
  native?: boolean;
}) {
  const classes = clsx(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-[11px] text-[15px] leading-[21px] tracking-[-0.01em] whitespace-nowrap transition-[filter,background-color,color] duration-200",
    BUTTON_TONE[tone],
    FOCUS,
    className,
  );
  const s = { height, width, ...style };
  const content = (
    <>
      {icon}
      {children}
    </>
  );
  if (href && native)
    return (
      <a href={href} className={classes} style={s}>
        {content}
      </a>
    );
  return href ? (
    <Link href={href} className={classes} style={s}>
      {content}
    </Link>
  ) : (
    <button type={type} className={classes} style={s} onClick={onClick}>
      {content}
    </button>
  );
}

/** Initials circle ("Jakub Čech" 46 px, the team stack 41 px). */
export function Initials({
  initials,
  tone,
  size = 46,
  textClassName,
  className,
  style,
}: {
  initials: string;
  tone: Tone;
  size?: number;
  textClassName?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const text =
    textClassName ??
    (size >= 46
      ? "text-[16px] leading-[22px] tracking-[-0.01em]"
      : size >= 41
        ? "text-[14px] leading-[19px] tracking-[-0.01em]"
        : "text-[13px] leading-[18px] tracking-[-0.004em]");
  return (
    <span
      aria-hidden="true"
      className={clsx("flex shrink-0 items-center justify-center rounded-full font-bold whitespace-nowrap", text, TONE[tone], className)}
      style={{ width: size, height: size, ...style }}
    >
      {initials}
    </span>
  );
}

/** 29 px status chip ("Aktivní", "TikTok potřebuje obnovu"). */
export function Chip({ tone, icon, children, className }: { tone: Tone | "neutral" | "danger"; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex h-[29px] w-max items-center gap-[7px] rounded-[9px] px-[10px] text-[13px] leading-[18px] font-bold tracking-[-0.005em] whitespace-nowrap",
        tone === "neutral" ? "bg-well text-text" : tone === "danger" ? "bg-[var(--state-changes-bg)] text-[var(--state-changes-fg)]" : TONE[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/** White card with a 1 px line and an 18 px radius. */
export function Card({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={clsx("rounded-[18px] border border-line bg-paper", className)} style={style}>
      {children}
    </div>
  );
}

/** 44 px rounded tile with an icon ("Uživatelé a role"). */
export function IconTile({ tone, size = 44, radius = 13, children }: { tone: Tone; size?: number; radius?: number; children: ReactNode }) {
  return (
    <span className={clsx("flex shrink-0 items-center justify-center", TONE[tone])} style={{ width: size, height: size, borderRadius: radius }}>
      {children}
    </span>
  );
}
