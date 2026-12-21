import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@/components/icons";

/**
 * Header of the editor pages (07, 08, 18, 48): a 42 px back button, a 32 px title with a
 * subtitle below, and the page's actions on the right. 69 px tall, 22 px under the navigation.
 */
export function EditorHeader({
  backHref,
  backLabel,
  title,
  subtitle,
  actions,
  actionsTop = 11,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  /** Offset of the actions from the title's top (11 px on 07, 12 px on 08, 8 px on 48). */
  actionsTop?: number;
}) {
  return (
    <header className="relative mt-[22px] h-[69px]">
      <Link
        href={backHref}
        aria-label={backLabel}
        title={backLabel}
        className="absolute top-[13px] left-0 flex size-[42px] items-center justify-center rounded-[12px] border border-line bg-paper text-ink transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ArrowLeftIcon />
      </Link>
      <h1 className="absolute top-0 left-[58px] text-[32px] leading-[44px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
        {title}
      </h1>
      <p className="absolute top-[48px] left-[59px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-muted">
        {subtitle}
      </p>
      {actions && (
        <div className="absolute right-0 flex gap-[14px]" style={{ top: actionsTop }}>
          {actions}
        </div>
      )}
    </header>
  );
}

/** White 44 px action with a border ("Historie úprav", "Uložit koncept"). */
export function SecondaryAction({
  href,
  icon,
  children,
  className,
}: {
  href?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const classes = clsx(
    "flex h-11 items-center justify-center gap-2 border border-line bg-paper text-[15px] leading-[21px] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    href && "hover:bg-hint",
    className,
  );
  return href ? (
    <Link href={href} className={classes}>
      {icon}
      {children}
    </Link>
  ) : (
    <span className={classes}>
      {icon}
      {children}
    </span>
  );
}
