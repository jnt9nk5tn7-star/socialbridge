import clsx from "clsx";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { AvatarTone, Member } from "@/lib/domain";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const AVATAR_TONE: Record<AvatarTone, string> = {
  hint: "bg-hint text-primary",
  lilac: "bg-lilac text-purple",
  mint: "bg-mint text-green",
  espresso: "bg-avatar text-on-avatar",
};

/** Initials in a circle ("Profil / KV"): 36 px in comments and the activity, 41 px for the approver. */
export function Avatar({
  member,
  tone = member.tone,
  size = 36,
  className,
  style,
}: {
  member: Member;
  tone?: AvatarTone;
  size?: 36 | 41;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "flex shrink-0 items-center justify-center rounded-full font-bold whitespace-nowrap",
        size === 41 ? "text-[15px] leading-[21px] tracking-[-0.014em]" : "text-[13px] leading-[18px] tracking-[-0.004em]",
        AVATAR_TONE[tone],
        className,
      )}
      style={{ ...style, width: size, height: size }}
    >
      {member.initials}
    </span>
  );
}

export type ActionTone = "primary" | "outline" | "outline-accent" | "hint";

const ACTION_TONE: Record<ActionTone, string> = {
  primary: "bg-primary text-on-primary hover:brightness-[1.06]",
  outline: "border border-line bg-paper text-ink hover:bg-hint",
  "outline-accent": "border border-line bg-paper text-primary hover:bg-hint",
  hint: "bg-hint text-primary hover:brightness-[0.97]",
};

/**
 * A 12 px radius button with an 18 px icon and a 15 px label. The prototype draws some labels
 * bold and some semibold, and gives the raised primary buttons a shadow. Without `href` the
 * button is shown but leads nowhere yet: its screen comes later.
 */
export function ActionButton({
  href,
  tone,
  icon,
  bold,
  raised,
  className,
  style,
  children,
}: {
  href?: string;
  tone: ActionTone;
  icon?: ReactNode;
  bold?: boolean;
  raised?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const classes = clsx(
    "flex items-center justify-center gap-2 rounded-[12px] text-[15px] leading-[21px] tracking-[-0.014em] whitespace-nowrap transition-[filter,background-color] duration-200",
    bold ? "font-bold" : "font-semibold",
    raised && "shadow-[var(--shadow-button)]",
    ACTION_TONE[tone],
    FOCUS,
    className,
  );
  const content = (
    <>
      {icon}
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

export type DecisionTone = "mint" | "pink" | "hint";

const DECISION_TONE: Record<DecisionTone, string> = {
  mint: "bg-mint text-green",
  pink: "bg-[var(--state-changes-bg)] text-[var(--state-changes-fg)]",
  hint: "bg-hint text-primary",
};

/** 28 px chip with a 14 px icon: a network's decision ("Schválit", "Vrátit", "Nová verze"). */
export function DecisionChip({
  tone,
  icon,
  className,
  style,
  children,
}: {
  tone: DecisionTone;
  icon: ReactNode;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <span
      className={clsx(
        "flex h-7 w-max items-center gap-[6px] rounded-[9px] px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap",
        DECISION_TONE[tone],
        className,
      )}
      style={style}
    >
      {icon}
      {children}
    </span>
  );
}

/** A label over a value ("Termín vydání" / "St 16. 12. v 19:00"). */
export function Field({ label, value, className, style }: { label: string; value: string; className?: string; style?: CSSProperties }) {
  return (
    <div className={clsx("flex flex-col gap-1 whitespace-nowrap", className)} style={style}>
      <span className="text-[13px] leading-[18px] font-medium tracking-[-0.004em] text-muted">{label}</span>
      <span className="text-[17px] leading-[23px] font-bold tracking-[-0.014em] text-ink">{value}</span>
    </div>
  );
}
