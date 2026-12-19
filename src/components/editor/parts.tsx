import clsx from "clsx";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type HourResult, type Network, type PostVariant } from "@/lib/domain";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Left edge of the page content in the prototype's frames; positions below are given in frame pixels. */
const FRAME_LEFT = 48;
/** Top of the page title in the frames ("Kdy příspěvek vydat?" at y 99). */
const FRAME_TITLE = 99;

/**
 * Header of the schedule, timeline and history pages (O01–O12): a 43 px back button with an
 * arrow, a 31 px title and the subtitle under it. Actions are placed by their frame position,
 * because their widths and gaps differ from page to page.
 */
export function FlowHeader({
  backHref,
  backLabel,
  title,
  subtitle,
  children,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative mt-[21px] h-[68px]">
      <Link
        href={backHref}
        aria-label={backLabel}
        title={backLabel}
        className={clsx(
          "absolute top-[12px] left-0 flex size-[43px] items-center justify-center rounded-[10px] border border-line bg-paper text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-text transition-colors duration-200 hover:bg-hint",
          FOCUS,
        )}
      >
        <span aria-hidden="true">←</span>
      </Link>
      <h1 className="absolute top-0 left-[59px] text-[31px] leading-[42px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
        {title}
      </h1>
      <p className="absolute top-[46px] left-[60px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
        {subtitle}
      </p>
      {children}
    </header>
  );
}

export type ButtonTone = "primary" | "secondary" | "hint";

const BUTTON_TONE: Record<ButtonTone, string> = {
  primary: "bg-primary text-on-primary hover:brightness-[1.06]",
  secondary: "border border-line bg-paper text-text hover:bg-hint",
  hint: "bg-hint text-primary hover:brightness-[0.97]",
};

/**
 * A 15 px bold button with a 10 px radius. Without `href` it is shown but does nothing yet:
 * its page comes with a later screen (approvals, accounts).
 */
export function FlowButton({
  href,
  tone,
  className,
  style,
  children,
}: {
  href?: string;
  tone: ButtonTone;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const classes = clsx(
    "flex items-center justify-center rounded-[10px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-pre transition-[filter,background-color] duration-200",
    BUTTON_TONE[tone],
    FOCUS,
    className,
  );
  return href ? (
    <Link href={href} className={classes} style={style}>
      {children}
    </Link>
  ) : (
    <span className={classes} style={style}>
      {children}
    </span>
  );
}

/** A header action at its frame position (x, y of the frame, width and height). */
export function HeaderAction({
  x,
  y,
  width,
  height,
  ...button
}: { x: number; y: number; width: number; height: number } & Omit<Parameters<typeof FlowButton>[0], "style" | "className">) {
  return (
    <FlowButton
      {...button}
      className="absolute"
      style={{ left: x - FRAME_LEFT, top: y - FRAME_TITLE, width, height }}
    />
  );
}

/** "@sever.outdoor" for profiles, the page name for LinkedIn and Facebook pages. */
export function profileHandle(network: Network, name: string) {
  return network === "linkedin" || network === "facebook" ? name : `@${name}`;
}

/** Network tile with "Instagram  /  Reel" and the profile under it (52 px row). */
export function VariantIdentity({
  variant,
  profile,
  className,
  style,
}: {
  variant: PostVariant;
  profile: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={clsx("flex h-[52px] w-[343px] items-center gap-[13px]", className)} style={style}>
      <NetworkBadge network={variant.network} size={34} />
      <div className="flex h-[49px] w-[274px] flex-col gap-px">
        <p className="text-[18px] leading-[25px] font-bold tracking-[-0.023em] whitespace-pre text-ink">
          {`${NETWORK_LABEL[variant.network]}  /  ${POST_FORMAT_LABEL[variant.format]}`}
        </p>
        <p className="text-[14px] leading-[19px] font-medium tracking-[-0.01em] whitespace-nowrap text-muted">
          {profileHandle(variant.network, profile)}
        </p>
      </div>
    </div>
  );
}

export type ChipTone = "idle" | "done" | "active" | "draft" | "problem";

const CHIP_TONE: Record<ChipTone, { chip: string; dot: string }> = {
  idle: { chip: "bg-step-idle text-muted", dot: "bg-muted" },
  done: { chip: "bg-mint text-green", dot: "bg-green" },
  active: { chip: "bg-hint text-primary", dot: "bg-primary" },
  draft: { chip: "bg-sand text-amber", dot: "bg-amber" },
  problem: { chip: "bg-[var(--state-changes-bg)] text-[var(--state-changes-fg)]", dot: "bg-[var(--state-changes-fg)]" },
};

/** 28 px status chip with a dot ("Modelový odhad", "Hotovo", "Čeká na žádost"). */
export function StatusChip({
  tone,
  href,
  className,
  style,
  children,
}: {
  tone: ChipTone;
  href?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const classes = clsx(
    "flex h-[28px] w-max items-center gap-[6px] rounded-[9px] px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.005em] whitespace-pre",
    CHIP_TONE[tone].chip,
    href && clsx("transition-[filter] duration-200 hover:brightness-[0.97]", FOCUS),
    className,
  );
  const content = (
    <>
      <span aria-hidden="true" className={clsx("size-[6px] shrink-0 rounded-[3px]", CHIP_TONE[tone].dot)} />
      {children}
    </>
  );
  return href ? (
    <Link href={href} className={classes} style={style}>
      {content}
    </Link>
  ) : (
    <span className={classes} style={style}>
      {content}
    </span>
  );
}

/** Terracotta text link with an arrow ("Celá osa  →", "Zobrazit účty a přístupy  →"), 34 px tall. */
export function ArrowLink({
  href,
  className,
  style,
  children,
}: {
  href?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const classes = clsx("flex h-[34px] w-max items-center gap-[7px] tracking-[-0.01em] whitespace-nowrap text-primary", className);
  const content = (
    <>
      <span className="text-[14px] leading-[19px] font-bold">{children}</span>
      <span aria-hidden="true" className="text-[16px] leading-[22px] font-semibold">
        →
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={clsx(classes, "underline-offset-4 hover:underline", FOCUS)} style={style}>
      {content}
    </Link>
  ) : (
    <span className={classes} style={style}>
      {content}
    </span>
  );
}

/**
 * Mint circle with the prototype's "✓" (traced, so it does not depend on a fallback font).
 * `glyph` is the font size the prototype draws the tick at.
 */
export function CheckDot({ size = 29, glyph = 15 }: { size?: number; glyph?: number }) {
  const box = (30 * glyph) / 16;
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-mint text-green" style={{ width: size, height: size }}>
      <svg width={box} height={box} viewBox="0 0 30 30" aria-hidden="true">
        <path d="M8.73 16.01L10.94 15.55L11.48 17.53L17.82 8.85L20.16 8.55L11.73 20.52L10.05 20.4Z" fill="currentColor" />
      </svg>
    </span>
  );
}

/** "4,2 %" */
export function percent(value: number) {
  return `${value.toLocaleString("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

/** "+0,8 p. b." */
export function points(value: number) {
  const text = Math.abs(value).toLocaleString("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${value < 0 ? "−" : "+"}${text} p. b.`;
}

const CHART = {
  compact: { width: 588, height: 146, base: 110, value: "text-[14px] leading-[19px]", label: "text-[13px] leading-[18px] tracking-[-0.005em]" },
  full: { width: 756, height: 304, base: 244, value: "text-[17px] leading-[23px]", label: "text-[15px] leading-[21px] tracking-[-0.01em]" },
};

/**
 * "Medián podle hodiny": a bar per hour with its median, the recommended hour in terracotta.
 * Compact in "Kdy příspěvek vydat?" (588 px), full with post counts in "Proč právě…" (756 px).
 * Bars keep the prototype's scale (pixels per percentage point) for each network.
 */
export function HourChart({
  hours,
  best,
  scale,
  size,
  className,
}: {
  hours: HourResult[];
  /** The recommended hour, HH:MM. */
  best: string;
  scale: number;
  size: keyof typeof CHART;
  className?: string;
}) {
  const chart = CHART[size];
  const column = chart.width / hours.length;
  return (
    <div className={clsx("absolute", className)} style={{ width: chart.width, height: chart.height }}>
      <ul className="contents">
        {hours.map((item, i) => {
          const top = item.hour === best;
          const bar = Math.round(item.value * scale);
          return (
            <li key={item.hour} className="absolute top-0 h-full" style={{ left: i * column, width: column }}>
              <span
                aria-hidden="true"
                className={clsx("absolute rounded-t-[7px] rounded-b-[1px]", top ? "bg-primary" : "bg-[var(--bar)]")}
                style={{ left: column * 0.18, width: column * 0.64, top: chart.base - bar, height: bar }}
              />
              <span
                className={clsx(
                  "absolute inset-x-0 text-center font-bold tracking-[-0.01em] whitespace-nowrap",
                  chart.value,
                  top ? "text-primary" : "text-text",
                )}
                style={{ top: chart.base - bar - 26 }}
              >
                {percent(item.value)}
              </span>
              <span
                className={clsx(
                  "absolute inset-x-0 text-center whitespace-nowrap",
                  chart.label,
                  top ? "font-bold text-primary" : "font-semibold text-muted",
                )}
                style={{ top: chart.base + 10 }}
              >
                {item.hour}
              </span>
              {size === "full" && (
                <span
                  className="absolute inset-x-0 text-center text-[13px] leading-[18px] font-medium tracking-[-0.005em] whitespace-nowrap text-muted"
                  style={{ top: chart.base + 33 }}
                >
                  {`n = ${item.count}`}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <span aria-hidden="true" className="absolute left-0 h-px w-full bg-line" style={{ top: chart.base }} />
    </div>
  );
}

/** Card used across these pages: white, 1 px line, 19 px radius unless the frame says otherwise. */
export function Panel({
  className,
  radius = 19,
  children,
  label,
}: {
  className?: string;
  radius?: number;
  children: ReactNode;
  label?: string;
}) {
  return (
    <section aria-label={label} className={clsx("relative shrink-0 border border-line bg-paper", className)} style={{ borderRadius: radius }}>
      {children}
    </section>
  );
}
