import clsx from "clsx";
import { webFontClass } from "@/components/marketing/fonts";

/** Presentation website: own background and the serif accent font. */
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return <div className={clsx(webFontClass, "flex min-h-full flex-1 flex-col bg-web-bg")}>{children}</div>;
}
