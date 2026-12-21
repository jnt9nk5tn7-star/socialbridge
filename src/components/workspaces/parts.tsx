import clsx from "clsx";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { InfoIcon } from "@/components/icons";
import { FOCUS } from "@/components/settings/parts";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import type { Tone, WorkspaceNetwork } from "@/lib/domain-settings";

export const WORKSPACES = "/prostory";
export const NEW_WORKSPACE = `${WORKSPACES}/novy`;

/** Tile colours ("Značka / CZ", "Značka / JČ"): espresso tiles carry apricot initials. */
export const TILE_TONE: Record<Tone, string> = {
  espresso: "bg-brand-tile text-[var(--apricot)]",
  lilac: "bg-lilac text-purple",
  mint: "bg-mint text-green",
  sand: "bg-sand text-amber",
  hint: "bg-hint text-primary",
};

/** Rounded square with initials or a country code ("CZ" 54 px, "SK" 72 px, "JČ" 27–39 px). */
export function CodeTile({
  code,
  tone,
  size,
  radius,
  textClassName,
  className,
  style,
}: {
  code: string;
  tone: Tone;
  size: number;
  radius: number;
  textClassName: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={clsx("flex shrink-0 items-center justify-center font-extrabold whitespace-nowrap", TILE_TONE[tone], textClassName, className)}
      style={{ width: size, height: size, borderRadius: radius, ...style }}
    >
      {code}
    </span>
  );
}

/** Network tile; Pinterest has no "Síť / …" component and shows a pink "P" tile instead. */
export function ProfileIcon({ network, size }: { network: WorkspaceNetwork; size: number }) {
  if (network !== "pinterest") return <NetworkBadge network={network} size={size} />;
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center bg-[var(--state-changes-bg)] text-[12px] leading-[17px] font-extrabold text-[var(--state-changes-fg)]"
      style={{ width: size, height: size, borderRadius: (9 / 31) * size }}
    >
      P
    </span>
  );
}

export const NETWORK_NAME: Record<WorkspaceNetwork, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  pinterest: "Pinterest",
};

export type ChipTone = "mint" | "sand" | "lilac" | "bg" | "muted" | "paper";

const CHIP_TONE: Record<ChipTone, string> = {
  mint: "bg-mint text-green",
  sand: "bg-sand text-amber",
  lilac: "bg-lilac text-purple",
  bg: "bg-bg text-text",
  muted: "bg-bg text-muted",
  paper: "bg-paper text-ink",
};

/** 31 px chip ("Připojeno", "Vlastník", "Pozvánka čeká"). */
export function Chip({ tone, children, className }: { tone: ChipTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex h-[31px] shrink-0 items-center justify-center rounded-[9px] px-[10px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] whitespace-nowrap",
        CHIP_TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

type ButtonTone = "primary" | "outline";

/** 48 px, 12 px radius button with a 16 px label ("Nový prostor", "Zrušit", "Přepnout prostor"). */
export function WsButton({
  href,
  tone,
  icon,
  width,
  height = 48,
  external,
  onClick,
  children,
  className,
}: {
  href?: string;
  tone: ButtonTone;
  icon?: ReactNode;
  width: number;
  height?: number;
  external?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  const classes = clsx(
    "inline-flex shrink-0 items-center justify-center gap-[9px] rounded-[12px] text-[16px] leading-[22px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-[filter,background-color] duration-200",
    tone === "primary" ? "bg-primary text-on-primary hover:brightness-[1.06]" : "border border-line bg-paper text-ink hover:bg-hint",
    FOCUS,
    className,
  );
  const style = { width, height };
  const content = (
    <>
      {icon}
      {children}
    </>
  );
  if (href && external)
    return (
      <a href={href} className={classes} style={style}>
        {content}
      </a>
    );
  return href ? (
    <Link href={href} className={classes} style={style}>
      {content}
    </Link>
  ) : (
    <button type="button" className={classes} style={style} onClick={onClick}>
      {content}
    </button>
  );
}

/** 60 px terracotta-tinted note with an info icon ("Nový prostor je soukromý…"). */
export function InfoBanner({ children }: { children: ReactNode }) {
  return (
    <p className="flex h-[60px] w-full items-center gap-3 rounded-[14px] bg-hint px-5 text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-text">
      <InfoIcon size={21} className="shrink-0 text-primary" />
      {children}
    </p>
  );
}
