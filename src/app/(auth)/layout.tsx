import { AuthShell } from "@/components/auth/AuthShell";
import { webFontClass } from "@/components/marketing/fonts";

/** Sign-in, registration and password recovery share one frame (Figma 10–19, M09–M19). */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={`${webFontClass} web-root fit-web flex min-h-full flex-1 flex-col`}>
      <AuthShell>{children}</AuthShell>
    </div>
  );
}
