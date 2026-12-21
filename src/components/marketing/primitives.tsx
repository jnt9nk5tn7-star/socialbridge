import clsx from "clsx";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

type Direction = "right" | "left" | "up" | "up-right";

const ARROWS: Record<Direction, string> = {
  right: "M4 12h15M13 6l6 6-6 6",
  left: "M20 12H5M11 6l-6 6 6 6",
  up: "M12 20V5M6 11l6-6 6 6",
  "up-right": "M7 17L17 7M8.5 7H17v8.5",
};

/**
 * The "→" glyph of the design. DM Sans from Google Fonts ships without U+2192,
 * so the arrow is drawn to keep its weight identical on every system.
 */
export function Arrow({ direction = "right", className }: { direction?: Direction; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={clsx("inline-block size-[0.82em] shrink-0", className)}
    >
      <path d={ARROWS[direction]} />
    </svg>
  );
}

/** Small uppercase label above a heading ("JAK FUNGUJE SOCIAL BRIDGE", "01 / TVORBA"). */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={clsx(
        "text-[13px] leading-[18px] font-bold tracking-[0.08em] whitespace-pre text-primary uppercase",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Instrument Serif italic accent line. */
export function Serif({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={clsx("block font-serif font-normal italic tracking-[-0.01em] text-primary", className)}>
      {children}
    </span>
  );
}

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

type ButtonProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "outline";
  className?: string;
  arrow?: boolean;
};

/** Website button: terracotta fill or white with a warm outline. Size comes from className. */
export function WebButton({ href, children, variant = "primary", className, arrow }: ButtonProps) {
  return (
    <Link
      href={href}
      className={clsx(
        "group inline-flex items-center justify-center gap-[13px] font-bold tracking-[-0.011em] whitespace-nowrap transition-[background-color,border-color,transform,translate,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:shadow-web-lift motion-reduce:hover:translate-y-0",
        variant === "primary"
          ? "bg-primary text-on-primary hover:bg-web-primary-shade"
          : "border border-web-outline bg-web-section text-ink hover:bg-hint",
        focus,
        className,
      )}
    >
      {children}
      {arrow && <Arrow className="size-[0.9em] transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />}
    </Link>
  );
}

/** Terracotta text link with an arrow ("Otevřít editor →"). */
export function TextLink({
  href,
  children,
  className,
  size = "lg",
}: {
  href: string;
  children: ReactNode;
  className?: string;
  size?: "lg" | "sm";
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "group inline-flex items-center font-bold tracking-[-0.011em] whitespace-nowrap text-primary",
        size === "lg" ? "h-10 gap-[10px] text-[17px] leading-[22px]" : "h-[42px] gap-2 text-[15px] leading-[19px]",
        focus,
        "rounded-md",
        className,
      )}
    >
      <span className="web-underline">{children}</span>
      <Arrow
        className={clsx(
          size === "lg" ? "size-[19px]" : "size-[16px]",
        )}
      />
    </Link>
  );
}

const ARCH =
  "M0 31.6176V12.9632C0 5.80374 5.80374 0 12.9632 0C20.1227 0 25.9265 5.80374 25.9265 12.9632V31.6176H19.2868V12.9632C19.2868 9.47075 16.4557 6.63971 12.9632 6.63971C9.47075 6.63971 6.63971 9.47075 6.63971 12.9632V31.6176H0Z";

/** Symbol box in the arch path's units: each arch is 51.25 % of the box wide. */
const BOX = 25.9265 / 0.5125;

/**
 * "Oblouky mostu": the logo's two arches blown up behind a section.
 * Numbers are Figma's: the clipping frame and, inside it, the symbol box.
 * `anchor="center"` positions the frame from the horizontal centre of the
 * parent (Figma x minus half the frame width it was drawn in).
 */
export function Arches({
  frame,
  symbol,
  opacity,
  designWidth,
  className,
}: {
  frame: { x: number; y: number; w: number; h: number };
  symbol: { x: number; y: number; size: number };
  opacity: number;
  /** Width of the Figma frame; when given, the arches stay centred on wider screens. */
  designWidth?: number;
  className?: string;
}) {
  const style: CSSProperties = {
    top: frame.y,
    width: frame.w,
    height: frame.h,
    opacity,
    left: designWidth ? `calc(50% + ${frame.x - designWidth / 2}px)` : frame.x,
  };
  return (
    <div aria-hidden="true" className={clsx("pointer-events-none absolute overflow-hidden", className)} style={style}>
      <svg
        className="absolute"
        style={{ left: symbol.x, top: symbol.y, width: symbol.size, height: symbol.size }}
        viewBox={`0 0 ${BOX} ${BOX}`}
      >
        <defs>
          <clipPath id="arches-terracotta">
            <path d={ARCH} transform={`translate(${BOX * 0.075} ${BOX * 0.1875})`} />
          </clipPath>
        </defs>
        <path d={ARCH} fill="#C54B2A" transform={`translate(${BOX * 0.075} ${BOX * 0.1875})`} />
        <path d={ARCH} fill="#F49B5E" transform={`translate(${BOX * 0.4125} ${BOX * 0.1875})`} />
        <g clipPath="url(#arches-terracotta)">
          <path d={ARCH} fill="#913B2B" transform={`translate(${BOX * 0.4125} ${BOX * 0.1875})`} />
        </g>
      </svg>
    </div>
  );
}

/** Image exported from Figma in a light and a night version; the theme decides which one shows. */
export function ThemedImage({
  name,
  alt,
  width,
  height,
  className,
  priority,
}: {
  name: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
}) {
  const common = {
    width,
    height,
    decoding: "async" as const,
    loading: priority ? ("eager" as const) : ("lazy" as const),
  };
  // Both exports stay stacked so the night one can fade in over the day one (320 ms).
  return (
    <span className={clsx("relative block", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static 2x export, sized by the design */}
      <img {...common} alt={alt} src={`/marketing/${name}.png`} className="block size-full" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static 2x export, sized by the design */}
      <img
        {...common}
        alt=""
        aria-hidden="true"
        src={`/marketing/${name}-noc.png`}
        className="web-themed-night absolute inset-0 block size-full"
      />
    </span>
  );
}
