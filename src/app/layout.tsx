import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { fitInitScript } from "@/lib/fit";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Social Bridge",
  description: "Plánování, publikace a analytika příspěvků na sociálních sítích",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="cs" className={`${dmSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Sets data-theme before first paint so the dark mode does not flash. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* Sets the zoom that fits the 1440 px frames to the window (src/lib/fit.ts). */}
        <script dangerouslySetInnerHTML={{ __html: fitInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
