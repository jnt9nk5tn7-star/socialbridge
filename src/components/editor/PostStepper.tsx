import clsx from "clsx";
import Link from "next/link";

export type Step = {
  label: string;
  /** Second line: who or when ("Klára Veselá", "Pá 18. 12."). */
  detail: string;
  /** Where the step leads; steps whose screens are not built yet have none. */
  href?: string;
};

/**
 * The "✓" of a finished step, traced from the prototype's glyph so it does not depend on
 * which fallback font draws U+2713.
 */
function DoneTick() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-label="hotovo" role="img">
      <path d="M8.73 16.01L10.94 15.55L11.48 17.53L17.82 8.85L20.16 8.55L11.73 20.52L10.05 20.4Z" fill="currentColor" />
    </svg>
  );
}

/** Steps are 164 px wide and 196 px apart, joined by 27 px lines ("Časová osa vydání"). */
const PITCH = 196;

/**
 * "Časová osa vydání" (Figma 27:3752): the six stages of a post across the editor pages.
 * Steps before `active` are done (mint tick), the active one is highlighted.
 */
export function PostStepper({
  steps,
  active,
  fullHref,
  queueHref,
  className,
}: {
  steps: Step[];
  active: number;
  /** "Celá osa  →": the post's whole timeline. */
  fullHref?: string;
  /** "Fronta" in place of "Celá osa" on a single post's approval (14–17, 26, 27): back to the queue. */
  queueHref?: string;
  className?: string;
}) {
  return (
    <nav aria-label="Časová osa vydání" className={clsx("relative h-[79px] rounded-[16px] border border-line bg-paper", className)}>
      <ol>
        {steps.map((step, i) => {
          const state = i < active ? "done" : i === active ? "active" : "idle";
          const content = (
            <>
              <span
                className={clsx(
                  "flex size-[30px] shrink-0 items-center justify-center rounded-[15px] font-bold tracking-[-0.01em]",
                  state === "done" && "bg-mint text-[16px] leading-[22px] text-green",
                  state === "active" && "bg-primary text-[14px] leading-[19px] text-on-primary",
                  state === "idle" && "bg-step-idle text-[14px] leading-[19px] text-muted",
                )}
              >
                {state === "done" ? <DoneTick /> : i + 1}
              </span>
              <span className="flex h-[43px] w-[105px] flex-col gap-[2px] whitespace-nowrap">
                <span
                  className={clsx(
                    "text-[15px] leading-[21px] font-bold tracking-[-0.01em]",
                    state === "done" && "text-ink",
                    state === "active" && "text-primary",
                    state === "idle" && "text-text",
                  )}
                >
                  {step.label}
                </span>
                <span
                  className={clsx(
                    "text-[12px] leading-[17px] font-medium tracking-[-0.005em]",
                    state === "active" ? "text-primary" : "text-muted",
                  )}
                >
                  {step.detail}
                </span>
              </span>
            </>
          );
          const classes = clsx(
            "absolute top-[9px] flex h-[59px] w-[164px] items-center gap-[10px] rounded-[12px] px-[10px]",
            state === "active" && "bg-hint",
          );
          return (
            <li key={step.label}>
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={clsx("absolute top-[38px] h-[2px] w-[27px]", i <= active ? "bg-step-line-done" : "bg-step-line")}
                  style={{ left: 178 + (i - 1) * PITCH }}
                />
              )}
              {step.href && state !== "active" ? (
                <Link
                  href={step.href}
                  className={clsx(
                    classes,
                    "transition-colors duration-200 hover:bg-well focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  )}
                  style={{ left: 12 + i * PITCH }}
                >
                  {content}
                </Link>
              ) : (
                <div className={classes} style={{ left: 12 + i * PITCH }} aria-current={state === "active" ? "step" : undefined}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <span aria-hidden="true" className="absolute top-[15px] left-[1185px] h-[47px] w-px bg-line" />
      {queueHref ? (
        <Link
          href={queueHref}
          className="absolute top-[18px] left-[1199px] flex h-[41px] w-[129px] items-center justify-center rounded-[10px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-nowrap text-text transition-colors duration-200 hover:bg-well focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Fronta
        </Link>
      ) : fullHref ? (
        <Link
          href={fullHref}
          className="absolute top-[18px] left-[1198px] flex h-[41px] w-[132px] items-center justify-center rounded-[10px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-pre text-text transition-colors duration-200 hover:bg-well focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {"Celá osa  →"}
        </Link>
      ) : (
        <span className="absolute top-[18px] left-[1198px] flex h-[41px] w-[132px] items-center justify-center rounded-[10px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-pre text-text">
          {"Celá osa  →"}
        </span>
      )}
    </nav>
  );
}
