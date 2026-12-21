import clsx from "clsx";
import { webFontClass } from "@/components/marketing/fonts";
import { SmoothAnchors } from "@/components/marketing/SmoothAnchors";

/** Presentation website: own background and the serif accent font. */
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={clsx(webFontClass, "web-root fit-web flex min-h-full flex-1 flex-col bg-web-bg")}>
      <SmoothAnchors />
      {children}
    </div>
  );
}
