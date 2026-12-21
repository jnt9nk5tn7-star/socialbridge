"use client";

import clsx from "clsx";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Arrow } from "@/components/marketing/primitives";

/*
 * Building blocks of the sign-in screens (Figma 10–19, M09–M19).
 * Mobile sizes first, desktop (xl, ≥1280 px) values from the 1440 frames.
 */

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <>
      <h1 className="text-[36px] leading-[44px] font-bold tracking-[-0.038em] text-ink xl:-ml-[2px] xl:text-[46px] xl:leading-[59px]">
        {title}
      </h1>
      {children && (
        <p className="mt-[6px] text-[16px] leading-[23px] font-medium tracking-[-0.01em] text-web-body xl:mt-4 xl:text-[17px] xl:leading-[25px]">
          {children}
        </p>
      )}
    </>
  );
}

const inputBox =
  "h-[54px] w-full rounded-[13px] border border-web-field-border bg-paper text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-ink transition-colors duration-200 placeholder:text-muted/70 hover:border-muted/50 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 xl:h-[57px] xl:text-[17px] xl:leading-[23px]";

type FieldProps = {
  label: string;
  /** Link shown at the right end of the label row ("Zapomenuté heslo?"). */
  aside?: ReactNode;
  className?: string;
} & ComponentProps<"input">;

export function Field({ label, aside, className, ...input }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex h-[21px] items-center justify-between">
        <label htmlFor={id} className="text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">
          {label}
        </label>
        {aside}
      </div>
      <input id={id} {...input} className={clsx(inputBox, "mt-2 px-[18px] xl:mt-[10px]")} />
    </div>
  );
}

export function PasswordField({ label, aside, className, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className={className}>
      <div className="flex h-[21px] items-center justify-between">
        <label htmlFor={id} className="text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative mt-2 xl:mt-[10px]">
        <input
          id={id}
          type={visible ? "text" : "password"}
          {...input}
          className={clsx(inputBox, "pr-[96px] pl-[18px] font-semibold")}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={id}
          className={clsx(
            "absolute top-1/2 right-[15px] -translate-y-1/2 rounded-md px-1 py-2 text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-primary",
            focus,
          )}
        >
          {visible ? "Skrýt" : "Zobrazit"}
        </button>
      </div>
    </div>
  );
}

/** Link placed in a label row. */
export function LabelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={clsx(
        "-my-3 flex h-[44px] items-center rounded-[11px] text-[14px] leading-5 font-semibold tracking-[-0.01em] text-primary hover:underline xl:h-[42px] xl:pr-[25px] xl:text-[15px] xl:leading-[21px]",
        focus,
      )}
    >
      {children}
    </Link>
  );
}

export function SubmitButton({
  children,
  pending,
  pendingLabel,
  className,
  icon = "right",
  ...rest
}: {
  children: ReactNode;
  pending?: boolean;
  pendingLabel?: string;
  icon?: "right" | "up-right" | "none";
} & ComponentProps<"button">) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      {...rest}
      className={clsx(
        "group flex h-[54px] w-full items-center justify-center gap-3 rounded-[14px] bg-primary text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-on-primary transition-[background-color,opacity,transform,translate,box-shadow] duration-200 ease-out enabled:hover:-translate-y-1 enabled:hover:bg-web-primary-shade enabled:hover:shadow-web-lift motion-reduce:hover:translate-y-0 disabled:cursor-progress disabled:opacity-80 xl:h-[58px] xl:text-[17px] xl:leading-[23px]",
        focus,
        className,
      )}
    >
      {pending ? (pendingLabel ?? "Chvilku…") : children}
      {!pending && icon !== "none" && <Arrow direction={icon} className="size-5 transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />}
    </button>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  icon = "right",
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "outline";
  icon?: "right" | "up-right";
  className?: string;
}) {
  return (
    <Link
      href={href}
      // Auth pages flip the session; a prefetch made before that would be stale.
      prefetch={false}
      className={clsx(
        "group flex h-[54px] w-full items-center justify-center gap-3 rounded-[14px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] transition-[background-color,transform,translate,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:shadow-web-lift motion-reduce:hover:translate-y-0 xl:h-[58px] xl:text-[17px] xl:leading-[23px]",
        variant === "primary"
          ? "bg-primary text-on-primary hover:bg-web-primary-shade"
          : "border border-web-field-border bg-paper text-ink hover:bg-hint",
        focus,
        className,
      )}
    >
      {children}
      <Arrow direction={icon} className="size-5 transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />
    </Link>
  );
}

/** Small muted line with an info icon under the main button. */
export function InfoRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={clsx(
        "flex min-h-[33px] items-center justify-center gap-2 text-[14px] leading-[19px] font-medium tracking-[-0.01em] text-muted xl:justify-start",
        className,
      )}
    >
      <Info aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.6} />
      {children}
    </p>
  );
}

const NOTICE = {
  note: "bg-hint text-web-body",
  error: "bg-web-error-bg text-web-error",
  success: "bg-web-mint text-web-green",
} as const;

/** Tinted box: peach note, red error or green success. */
export function Notice({
  tone,
  children,
  className,
  icon = tone !== "note",
}: {
  tone: keyof typeof NOTICE;
  children: ReactNode;
  className?: string;
  icon?: boolean;
}) {
  const Icon = tone === "success" ? CircleCheck : CircleAlert;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={clsx(
        "flex items-center gap-[10px] rounded-[14px] px-[15px] py-[17px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] xl:py-[18px]",
        tone === "success" && "py-6 text-[15px] leading-[21px] font-bold xl:py-[30px] xl:pl-5",
        NOTICE[tone],
        className,
      )}
    >
      {icon && <Icon aria-hidden="true" className={clsx("shrink-0", tone === "success" ? "size-5" : "size-4")} strokeWidth={1.8} />}
      <span>{children}</span>
    </div>
  );
}

/** "Ještě nemáte účet? Zaregistrujte se" style line, centred. */
export function PromptLink({
  prompt,
  children,
  href,
  onClick,
  className,
}: {
  prompt?: string;
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
}) {
  const action = clsx("rounded-md font-bold text-primary hover:underline", focus);
  return (
    <p
      className={clsx(
        "flex h-[44px] items-center justify-center gap-[7px] text-[15px] leading-[21px] tracking-[-0.01em] xl:h-10",
        className,
      )}
    >
      {prompt && <span className="font-medium text-muted">{prompt}</span>}
      {href ? (
        <Link href={href} className={action}>
          {children}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={action}>
          {children}
        </button>
      )}
    </p>
  );
}

/** Six single-digit boxes; typing moves forward, Backspace moves back, paste fills all. */
export function CodeInput({
  value,
  onChange,
  invalid,
  label = "Ověřovací kód",
}: {
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
  label?: string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const labelId = useId();
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  function setAt(i: number, digit: string) {
    const next = digits.slice();
    next[i] = digit;
    onChange(next.join("").slice(0, 6));
  }

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">
        {label}
      </p>
      <div className="mt-2 flex justify-between gap-2 xl:mt-[10px]">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Číslice ${i + 1}`}
            aria-invalid={invalid || undefined}
            maxLength={1}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              if (v.length > 1) {
                onChange(v.slice(0, 6));
                refs.current[Math.min(v.length, 6) - 1]?.focus();
                return;
              }
              setAt(i, v);
              if (v && i < 5) refs.current[i + 1]?.focus();
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !d && i > 0) refs.current[i - 1]?.focus();
              if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
              if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
            }}
            onPaste={(e) => {
              const v = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
              if (v) {
                e.preventDefault();
                onChange(v);
                refs.current[Math.min(v.length, 6) - 1]?.focus();
              }
            }}
            className={clsx(
              "size-[50px] rounded-[12px] border bg-paper text-center text-[24px] leading-8 font-semibold text-ink transition-colors duration-200 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 min-[390px]:size-[52px] xl:size-[72px] xl:text-[28px]",
              invalid ? "border-web-error-border text-web-error" : "border-web-field-border",
            )}
          />
        ))}
      </div>
    </div>
  );
}
