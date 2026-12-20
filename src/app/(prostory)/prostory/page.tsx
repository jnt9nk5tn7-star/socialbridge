import { Suspense } from "react";
import { WorkspaceList } from "@/components/workspaces/WorkspaceList";
import { demoWorkspaces, newWorkspace } from "@/lib/demo-settings";

export const metadata = { title: "Pracovní prostory · Social Bridge" };

async function Content({ searchParams }: { searchParams: PageProps<"/prostory">["searchParams"] }) {
  const { novy } = await searchParams;
  // After "Nastavení prostoru" (P02–P04) the new workspace joins the list.
  const workspaces = novy ? [...demoWorkspaces, newWorkspace("Sever Polsko", ["instagram", "facebook"])] : demoWorkspaces;
  return <WorkspaceList workspaces={workspaces} />;
}

export default function WorkspacesPage({ searchParams }: PageProps<"/prostory">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
