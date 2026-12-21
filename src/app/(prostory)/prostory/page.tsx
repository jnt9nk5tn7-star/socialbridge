import { Suspense } from "react";
import { readSetup } from "@/components/workspaces/SetupShell";
import { WorkspaceList } from "@/components/workspaces/WorkspaceList";
import { redirect } from "next/navigation";
import { listWorkspaceCards } from "@/lib/data/workspaces";
import { demoWorkspaces, newWorkspace } from "@/lib/demo-settings";
import { isDemoMode, requireSession } from "@/lib/session";

export const metadata = { title: "Pracovní prostory · Social Bridge" };

async function Content({ searchParams }: { searchParams: PageProps<"/prostory">["searchParams"] }) {
  if (!isDemoMode()) {
    const session = await requireSession();
    // A new account starts by setting up its first workspace.
    if (!session.workspaces.length) redirect("/prostory/novy");
    return <WorkspaceList live workspaces={await listWorkspaceCards(session.workspaces, session.workspace?.id ?? null)} />;
  }
  const query = await searchParams;
  if (!query.novy) return <WorkspaceList workspaces={demoWorkspaces} />;
  // After "Nastavení prostoru" (P02–P04) the new workspace joins the list with the chosen setup.
  const setup = readSetup(query);
  const search = new URLSearchParams({ nazev: setup.name, profily: setup.networks.join(",") });
  if (setup.people.length) search.set("lide", setup.people.join(","));
  const workspaces = [...demoWorkspaces, newWorkspace(setup.name, setup.networks, setup.people)];
  return <WorkspaceList workspaces={workspaces} setupQuery={search.toString()} />;
}

export default function WorkspacesPage({ searchParams }: PageProps<"/prostory">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
