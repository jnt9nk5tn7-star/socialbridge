import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { DecisionChip } from "@/components/approval/parts";
import { ArrowDownRightIcon, ArrowLeftIcon, ArrowUpRightIcon } from "@/components/icons";
import { BackButton } from "@/components/post/BackButton";
import type { Delta, RankLabels, ResultChart, ResultPeriod } from "@/lib/domain-results";

export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** "+18,5 %" in mint with an up arrow, "−0,06 p. b." in pink with a down arrow (28 px chip). */
export function DeltaChip({ delta, className, style }: { delta: Delta; className?: string; style?: CSSProperties }) {
  if (delta.trend === "none") return <DeltaBadge delta={delta} className={className} style={style} />;
  const up = delta.trend === "up";
  return (
    <DecisionChip
      tone={up ? "mint" : "pink"}
      icon={up ? <ArrowUpRightIcon size={14} /> : <ArrowDownRightIcon size={14} />}
      className={className}
      style={style}
    >
      {delta.text}
    </DecisionChip>
  );
}

/** The same change without an icon, in the report ("+18,5 %"). */
export function DeltaBadge({ delta, className, style }: { delta: Delta; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={clsx(
        "flex h-7 w-max items-center rounded-[9px] px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap",
        delta.trend === "up"
          ? "bg-mint text-green"
          : delta.trend === "down"
            ? "bg-[var(--state-changes-bg)] text-[var(--state-changes-fg)]"
            : "bg-well text-muted",
        className,
      )}
      style={style}
    >
      {delta.text}
    </span>
  );
}

/** "Délka období": 45 px track with "7 dní" and "28 dní", each a link that keeps the page. */
export function PeriodSwitch({ period, hrefs }: { period: ResultPeriod; hrefs: Record<ResultPeriod, string> }) {
  const options: { value: ResultPeriod; label: string; width: number }[] = [
    { value: "7", label: "7 dní", width: 100 },
    { value: "28", label: "28 dní", width: 111 },
  ];
  return (
    <nav aria-label="Délka období" className="flex h-[45px] w-[224px] items-center gap-1 rounded-[13px] bg-segment px-1">
      {options.map((option) => {
        const active = option.value === period;
        return (
          <Link
            key={option.value}
            href={hrefs[option.value]}
            aria-current={active ? "page" : undefined}
            style={{ width: option.width }}
            className={clsx(
              "flex h-[37px] items-center justify-center rounded-[9px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap transition-colors duration-200",
              active ? "bg-segment-active text-ink shadow-[0_1px_2px_#0f1a3d14]" : "text-segment-text hover:text-ink",
              FOCUS,
            )}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** "Vybrané období" / "Předchozí období" swatches above a chart. */
export function ChartLegend({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={clsx("flex h-[23px] items-center gap-[9px]", className)} style={style}>
      <span className="size-[11px] rounded-[3px] bg-primary" />
      <span className="text-[13px] leading-[18px] font-semibold tracking-[-0.004em] whitespace-nowrap text-text">
        Vybrané období
      </span>
      <span className="size-[11px] rounded-[3px] bg-[var(--bar-previous)]" />
      <span className="text-[13px] leading-[18px] font-semibold tracking-[-0.004em] whitespace-nowrap text-muted">
        Předchozí období
      </span>
    </div>
  );
}

/**
 * "Vývoj podle data vydání": five gridlines from 10 px down to the baseline (`plot` px apart in
 * all, 159 in the overview, 161 in the report) above the labels, the buckets spread evenly from 60 px. Each bucket holds the previous bar and the selected one,
 * 6 px apart and centred; a day without posts keeps its gap. Bars have a 5 px top radius.
 */
export function BarChart({
  chart,
  width,
  barWidth,
  plot = 159,
  className,
  style,
}: {
  chart: ResultChart;
  /** px, or a CSS width such as "auto" for a chart stretched by its position. */
  width: number | string;
  barWidth: number;
  plot?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const base = 10 + plot;
  const height = (value?: number) => (value === undefined ? 0 : Math.round((value / chart.max) * plot));
  return (
    <div className={clsx(!/\babsolute\b/.test(className ?? "") && "relative", className)} style={{ ...style, width, height: base + 26 }} role="img" aria-label={chart.title}>
      {chart.ticks.map((tick, i) => {
        const top = base - (i * plot) / 4;
        return (
          <div key={tick}>
            <span className="absolute h-px bg-line" style={{ left: 60, right: 0, top }} />
            <span
              className="absolute left-px text-[12px] leading-[17px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted"
              style={{ top: top - 8 }}
            >
              {tick}
            </span>
          </div>
        );
      })}
      <div className="absolute top-0 right-0 bottom-0 left-[60px] flex">
        {chart.buckets.map((bucket) => (
          <div key={bucket.label} className="relative flex-1">
            <div className="absolute inset-x-0 top-0 flex items-end justify-center gap-[6px]" style={{ height: base }}>
              {[bucket.previous, bucket.current].map((value, i) => (
                <span
                  key={i}
                  className={clsx("rounded-t-[5px]", i === 0 ? "bg-[var(--bar-previous)]" : "bg-primary")}
                  style={{ width: barWidth, height: height(value) }}
                />
              ))}
            </div>
            <span style={{ top: base + 7 }} className="absolute inset-x-0 text-center text-[12px] leading-[17px] font-semibold tracking-[-0.004em] whitespace-nowrap text-muted">
              {bucket.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** White card with a 1 px line border ("Srovnání období", "Tip z dat"). Position it with `className` (absolute or relative). */
export function Card({
  as: Tag = "section",
  radius = 20,
  shadow,
  className,
  style,
  children,
  ...rest
}: {
  as?: "section" | "div" | "article";
  radius?: number;
  shadow?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  "aria-labelledby"?: string;
  "aria-label"?: string;
}) {
  return (
    <Tag
      className={clsx("border border-line bg-paper", shadow && "shadow-[var(--shadow-card)]", className)}
      style={{ ...style, borderRadius: radius }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Header of the pages under the results (21–24, 44–47): a 42 px back button that returns to
 * where the page was opened from, a 32 px title at x 58 and a line below; actions on the right.
 */
export function ResultsHeader({
  fallback,
  title,
  subtitle,
  actions,
}: {
  fallback: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <header className="relative mt-[22px] h-[69px]">
      <BackButton
        fallback={fallback}
        className={clsx(
          "absolute top-[13px] left-0 flex size-[42px] items-center justify-center rounded-[12px] border border-line bg-paper text-ink transition-colors duration-200 hover:bg-hint",
          FOCUS,
        )}
      >
        <ArrowLeftIcon />
        <span className="sr-only">Zpět</span>
      </BackButton>
      <h1 className="absolute top-0 left-[58px] text-[32px] leading-[44px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
        {title}
      </h1>
      <p className="absolute top-[48px] left-[59px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-muted">
        {subtitle}
      </p>
      {actions && <div className="absolute top-[8px] right-0 flex gap-[14px]">{actions}</div>}
    </header>
  );
}

/** "Dosah 32 480": a 47 px row with the label left and the value right. */
export function ValueRow({ label, value, accent, className }: { label: string; value: string; accent?: boolean; className?: string }) {
  return (
    <div className={clsx("flex h-[47px] items-center justify-between tracking-[-0.014em] whitespace-nowrap", className)}>
      <span className="text-[15px] leading-[21px] font-medium text-text">{label}</span>
      <span className={clsx("text-[17px] leading-[23px] font-bold", accent ? "text-primary" : "text-ink")}>{value}</span>
    </div>
  );
}

/** A 9 px track in Hint with the share filled in Terakota. */
export function ShareBar({ share, width, height = 9, className, style }: { share: number; width: number | string; height?: number; className?: string; style?: CSSProperties }) {
  return (
    <span className={clsx(!/\babsolute\b/.test(className ?? "") && "relative", "block rounded-[5px] bg-hint", className)} style={{ ...style, width, height }}>
      <span className="absolute inset-y-0 left-0 rounded-[5px] bg-primary" style={{ width: `${Math.round(share * 1000) / 10}%` }} />
    </span>
  );
}

/** Heading and columns of the ranked list on Instagram ("Vybrané Reels"), as in the prototype. */
export const REELS_LABELS: RankLabels = {
  title: "Vybrané Reels",
  compareTitle: "Porovnání Reels",
  note: "Podle míry uložení za prvních 72 hodin",
  columns: ["Dosah", "Uložení", "Míra uložení"],
  unit: "Reels",
};

/**
 * A post's picture. Stored media come as signed URLs (valid for an hour), which are shown as they
 * are; without a picture the frame stays in the inset colour.
 */
export function Thumb({
  src,
  width,
  height,
  priority,
  className,
}: {
  src: string;
  width: number;
  height: number;
  priority?: boolean;
  className?: string;
}) {
  if (!src) return <span aria-hidden className={clsx("block bg-well", className)} />;
  return (
    <Image
      src={src}
      alt=""
      width={width}
      height={height}
      priority={priority}
      unoptimized={/^https?:/.test(src)}
      className={clsx("object-cover", className)}
    />
  );
}
