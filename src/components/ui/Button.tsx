import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/** Primary call to action ("Nový příspěvek"): 44 px tall, 12 px radius, 15 px bold. */
export function PrimaryButton({
  href,
  icon,
  children,
  className,
  style,
  ...rest
}: { href?: string; icon?: ReactNode; children: ReactNode } & Omit<ComponentProps<"button">, "children">) {
  const classes = clsx(
    "inline-flex h-11 items-center justify-center gap-2 rounded-[12px] bg-primary px-[22px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-on-primary whitespace-nowrap shadow-[var(--shadow-button)] transition-[filter] duration-200 hover:brightness-[1.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={classes} style={style}>
        {icon}
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} style={style} {...rest}>
      {icon}
      {children}
    </button>
  );
}

/** Square 38 px control with a 1 px border ("Předchozí / Další období"). */
export function IconButton({ label, children, className, ...rest }: { label: string } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        "inline-flex size-[38px] shrink-0 items-center justify-center rounded-[9px] border border-control-border bg-control text-ink transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
