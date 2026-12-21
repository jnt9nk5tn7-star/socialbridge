"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/**
 * "Zpět" in the prototype goes back to wherever the post was opened from (GO_BACK).
 * Opened directly, with no page of ours to return to, it falls back to `fallback`.
 */
export function BackButton({
  fallback,
  className,
  children,
}: {
  fallback: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={clsx("cursor-pointer", className)}
      onClick={() => {
        const cameFromApp = document.referrer.startsWith(window.location.origin) && window.history.length > 1;
        if (cameFromApp) router.back();
        else router.push(fallback);
      }}
    >
      {children}
    </button>
  );
}
