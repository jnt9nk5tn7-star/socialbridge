import { Suspense } from "react";
import { WorkspaceNav } from "@/components/workspaces/WorkspaceNav";
import { demoUser } from "@/lib/demo";
import { isDemoMode, requireSession } from "@/lib/session";

async function Nav() {
  if (isDemoMode()) return <WorkspaceNav user={demoUser} current="Česko" />;
  const { user, workspace } = await requireSession();
  return <WorkspaceNav user={{ name: user.name, initials: user.initials }} current={workspace?.name ?? ""} />;
}

/** The workspace overview (P01–P08) sits outside the app bar of a single workspace. */
export default function WorkspacesLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="fit-app flex flex-1 flex-col">
      <Suspense fallback={<WorkspaceNav user={{ name: "", initials: "" }} current="" />}>
        <Nav />
      </Suspense>
      <main className="mx-auto w-full max-w-[1440px] flex-1 pb-9">{children}</main>
    </div>
  );
}
