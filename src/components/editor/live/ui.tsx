import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import type { Step } from "../PostStepper";

/**
 * Compact building blocks of the live post flow (brief → content → times → approval → timeline).
 * The flow is laid out fluidly at its real size inside `.fit-reset`, so a wide window shows more
 * of the post instead of bigger controls.
 */

export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** The page of the flow: real size, full width of the content column. */
export function FlowPage({ children }: { children: ReactNode }) {
  return <div className="fit-reset pt-4 pb-6">{children}</div>;
}

/** Back button, title with a subtitle, and the page's actions on the right. */
export function LiveHeader({
  backHref,
  backLabel,
  title,
  subtitle,
  actions,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex min-h-[44px] flex-wrap items-center gap-x-3 gap-y-2">
      <Link
        href={backHref}
        aria-label={backLabel}
        title={backLabel}
        className={clsx("flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-line bg-paper text-ink transition-colors duration-200 hover:bg-hint", FOCUS)}
      >
        <ArrowLeftIcon />
      </Link>
      <div className="min-w-[180px] flex-1">
        <h1 className="truncate text-[22px] leading-[28px] font-bold tracking-[-0.03em] text-ink">{title}</h1>
        {subtitle && <p className="truncate text-[13px] leading-[18px] font-medium text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Ticks of finished steps. */
function Tick() {
  return (
    <svg width="14" height="14" viewBox="0 0 30 30" aria-label="hotovo" role="img">
      <path d="M8.73 16.01L10.94 15.55L11.48 17.53L17.82 8.85L20.16 8.55L11.73 20.52L10.05 20.4Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** "Časová osa vydání" in one slim row: the six stages, the active one highlighted. */
export function LiveStepper({ steps, active, fullHref }: { steps: Step[]; active: number; fullHref?: string }) {
  return (
    <nav aria-label="Časová osa vydání" className="mt-3 flex items-center gap-1 overflow-x-auto rounded-[14px] border border-line bg-paper p-1.5">
      <ol className="flex min-w-0 flex-1 items-center gap-1">
        {steps.map((step, i) => {
          const state = i < active ? "done" : i === active ? "active" : "idle";
          const content = (
            <>
              <span
                className={clsx(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] leading-none font-bold",
                  state === "done" && "bg-mint text-green",
                  state === "active" && "bg-primary text-on-primary",
                  state === "idle" && "bg-step-idle text-muted",
                )}
              >
                {state === "done" ? <Tick /> : i + 1}
              </span>
              <span className={clsx("min-w-0 flex-col", state === "active" ? "flex" : "hidden sm:flex")}>
                <span className={clsx("truncate text-[13px] leading-[17px] font-bold", state === "active" ? "text-primary" : state === "done" ? "text-ink" : "text-text")}>
                  {step.label}
                </span>
                <span className={clsx("truncate text-[11px] leading-[14px] font-medium", state === "active" ? "text-primary" : "text-muted")}>{step.detail}</span>
              </span>
            </>
          );
          const classes = clsx("flex h-11 min-w-0 items-center gap-2 rounded-[10px] px-2.5", state === "active" && "bg-hint");
          return (
            <li key={step.label} className={clsx("flex min-w-0 items-center gap-1", i > 0 && "flex-1")}>
              {i > 0 && <span aria-hidden="true" className={clsx("h-[2px] min-w-2 flex-1 rounded-full", i <= active ? "bg-step-line-done" : "bg-step-line")} />}
              {step.href && state !== "active" ? (
                <Link href={step.href} title={`${step.label}: ${step.detail}`} className={clsx(classes, "transition-colors duration-200 hover:bg-well", FOCUS)}>
                  {content}
                </Link>
              ) : (
                <div className={classes} title={`${step.label}: ${step.detail}`} aria-current={state === "active" ? "step" : undefined}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {fullHref && (
        <>
          <span aria-hidden="true" className="mx-1 h-8 w-px shrink-0 bg-line" />
          <Link
            href={fullHref}
            className={clsx("flex h-9 shrink-0 items-center rounded-[10px] px-3 text-[13px] font-bold whitespace-nowrap text-text transition-colors duration-200 hover:bg-well", FOCUS)}
          >
            Celá osa →
          </Link>
        </>
      )}
    </nav>
  );
}

/** A white card of the flow. */
export function Card({ children, className, label, labelledBy }: { children: ReactNode; className?: string; label?: string; labelledBy?: string }) {
  return (
    <section aria-label={label} aria-labelledby={labelledBy} className={clsx("rounded-[16px] border border-line bg-paper p-5 shadow-[var(--shadow-card)]", className)}>
      {children}
    </section>
  );
}

/** Small uppercase heading of a card ("ČASY PODLE SÍTÍ"). */
export function Eyebrow({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="text-[11px] leading-[15px] font-bold tracking-[0.06em] text-primary uppercase">
      {children}
    </h2>
  );
}

const BUTTON = {
  primary: "bg-primary text-on-primary shadow-[var(--shadow-button)] hover:brightness-[1.06]",
  secondary: "border border-line bg-paper text-text hover:bg-hint",
  outline: "border border-primary/40 bg-paper text-primary hover:bg-hint",
  ghost: "text-muted hover:bg-well",
} as const;

export type ButtonTone = keyof typeof BUTTON;

/** The flow's 40 px button classes. */
export function buttonClass(tone: ButtonTone, className?: string) {
  return clsx(
    "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] leading-[19px] font-bold whitespace-nowrap transition-[filter,background-color] duration-200 disabled:pointer-events-none disabled:opacity-60",
    BUTTON[tone],
    FOCUS,
    className,
  );
}

/** Inline error under a form. */
export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-[13px] leading-[18px] font-semibold text-primary">
      {children}
    </p>
  );
}

/** A grey row with a network badge, the profile and something on the right (time, status). */
export const ROW = "flex min-h-[52px] items-center gap-3 rounded-[12px] bg-well px-3 py-2";

export const INPUT = clsx("h-9 rounded-[9px] border border-line bg-paper px-2 text-[14px] font-bold text-ink", FOCUS);
