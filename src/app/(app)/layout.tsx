import { Suspense } from "react";
import { AppNav, AppNavView } from "@/components/layout/AppNav";
import { demoUser, demoWorkspace } from "@/lib/demo";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={<AppNavView workspace={demoWorkspace} user={demoUser} pathname={null} />}>
        <AppNav workspace={demoWorkspace} user={demoUser} />
      </Suspense>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-12 pb-9">{children}</main>
    </>
  );
}
