import { Suspense } from "react";
import { AppNav, AppNavView } from "@/components/layout/AppNav";
import { MobileNav, MobileNavView } from "@/components/layout/MobileNav";
import { demoUser, demoWorkspace } from "@/lib/demo";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** The bar with the signed-in user and their current workspace (sends a new account to set one up). */
async function Nav() {
  const props = isDemoMode()
    ? { workspace: demoWorkspace, user: demoUser }
    : await requireWorkspace().then(({ user, workspace }) => ({ workspace: { name: workspace.name }, user: { name: user.name, initials: user.initials } }));
  return (
    <>
      <AppNav {...props} />
      <MobileNav {...props} />
    </>
  );
}

const EMPTY = { name: "" };
const NOBODY = { name: "", initials: "" };

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="fit-app flex flex-1 flex-col">
      <Suspense
        fallback={
          <>
            <AppNavView workspace={EMPTY} user={NOBODY} pathname={null} />
            <MobileNavView workspace={EMPTY} user={NOBODY} pathname={null} />
          </>
        }
      >
        <Nav />
      </Suspense>
      {/* Phones: the screens with their own phone layout pad themselves; the tab bar covers the last 64 px. */}
      <main className="mx-auto w-full flex-1 px-12 pb-9 max-md:px-0 max-md:pb-[calc(64px/var(--fit-app,1))]">{children}</main>
    </div>
  );
}
