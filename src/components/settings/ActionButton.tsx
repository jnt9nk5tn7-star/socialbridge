"use client";

import clsx from "clsx";
import { useState, useTransition, type ReactNode } from "react";
import { Btn, type ButtonTone } from "./parts";

/**
 * A settings button that runs a Server Function ("Pozastavit publikaci", "Odeslat pozvánku").
 * The function redirects when it succeeds; an error shows under the button.
 */
export function ActionButton({
  action,
  tone,
  height,
  width,
  className,
  icon,
  children,
  pendingLabel,
}: {
  action: () => Promise<{ error: string } | void>;
  tone: ButtonTone;
  height?: number;
  width?: number;
  className?: string;
  icon?: ReactNode;
  children: ReactNode;
  pendingLabel?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const absolute = className?.includes("absolute");
  const button = (
    <Btn
      tone={tone}
      height={height}
      width={width}
      icon={icon}
      className={absolute ? undefined : clsx("w-full", className)}
      onClick={() =>
        start(async () => {
          setError(null);
          const result = await action();
          if (result?.error) setError(result.error);
        })
      }
    >
      {pending && pendingLabel ? pendingLabel : children}
    </Btn>
  );
  return (
    <div className={clsx("relative", absolute ? className : "flex flex-col")} aria-busy={pending}>
      {button}
      {error && (
        <p role="alert" className="absolute top-full right-0 left-0 mt-1 text-[13px] leading-[18px] font-semibold text-[var(--state-changes-fg)]">
          {error}
        </p>
      )}
    </div>
  );
}
