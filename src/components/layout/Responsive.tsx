import clsx from "clsx";
import type { ReactNode } from "react";

/**
 * Below 768 px the 1440 px app frame would be shrunk to about a quarter, so the key screens
 * (plan, approvals, results) have their own phone layout. `PhoneOnly` lays it out at real size
 * inside the frame (`.fit-reset`); `DesktopOnly` hides the frame layout on phones.
 */
export function PhoneOnly({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("fit-reset px-4 pt-4 pb-6 md:hidden", className)}>{children}</div>;
}

export function DesktopOnly({ children }: { children: ReactNode }) {
  return <div className="max-md:hidden">{children}</div>;
}
