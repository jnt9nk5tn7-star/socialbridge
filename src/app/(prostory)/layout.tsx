import { WorkspaceNav } from "@/components/workspaces/WorkspaceNav";
import { demoUser } from "@/lib/demo";

/** The workspace overview (P01–P08) sits outside the app bar of a single workspace. */
export default function WorkspacesLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <WorkspaceNav user={demoUser} current="Česko" />
      <main className="mx-auto w-full max-w-[1440px] flex-1 pb-9">{children}</main>
    </>
  );
}
