import { Suspense } from "react";
import { AppNav, AppNavView } from "@/components/layout/AppNav";
import { demoUser, demoWorkspace } from "@/lib/demo";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** The bar with the signed-in user and their current workspace (sends a new account to set one up). */
async function Nav() {
  if (isDemoMode()) return <AppNav workspace={demoWorkspace} user={demoUser} />;
  const { user, workspace } = await requireWorkspace();
  return <AppNav workspace={{ name: workspace.name }} user={{ name: user.name, initials: user.initials }} />;
}

const EMPTY = { name: "" };

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="fit-app flex flex-1 flex-col">
      <Suspense fallback={<AppNavView workspace={EMPTY} user={{ name: "", initials: "" }} pathname={null} />}>
        <Nav />
      </Suspense>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-12 pb-9">{children}</main>
    </div>
  );
}
