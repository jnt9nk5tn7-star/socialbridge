import clsx from "clsx";
import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

/**
 * "Social Bridge / Logotyp" as used on the website. The design scales one
 * component (186 px wide in the footer); width picks the scale.
 * The night frames in Figma keep the dark word mark, which is unreadable on
 * the dark background, so the text follows the ink colour instead.
 */
export function WebLogo({ width = 186, className }: { width?: number; className?: string }) {
  const k = width / 186;
  return (
    <Link
      href="/"
      aria-label="Social Bridge – úvod"
      className={clsx(
        "inline-flex shrink-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className,
      )}
      style={{ gap: 9.62 * k, width }}
    >
      <span className="shrink-0" style={{ width: 45.97 * k, height: 27.79 * k }}>
        <LogoMark className="size-full" />
      </span>
      <span
        className="font-extrabold tracking-[-0.046em] whitespace-nowrap text-ink"
        style={{ fontSize: 22.448 * k, lineHeight: `${32.07 * k}px` }}
      >
        Social Bridge
      </span>
    </Link>
  );
}
