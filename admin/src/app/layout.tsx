import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Social Bridge Admin",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="cs">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#fbfaf7", color: "#302523", margin: 0 }}>
        {children}
      </body>
    </html>
  );
}
