import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { readSetup } from "@/components/workspaces/SetupShell";
import { WorkspaceDetail } from "@/components/workspaces/WorkspaceDetail";
import { listWorkspaceCards } from "@/lib/data/workspaces";
import { findWorkspace, newWorkspace } from "@/lib/demo-settings";
import { isDemoMode, requireSession } from "@/lib/session";

export const metadata = { title: "Pracovní prostor · Social Bridge" };

async function Content({ params, searchParams }: PageProps<"/prostory/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isDemoMode()) {
    const session = await requireSession();
    const own = session.workspaces.find((w) => w.id === id);
    if (!own) notFound();
    const [workspace] = await listWorkspaceCards([own], session.workspace?.id ?? null);
    return <WorkspaceDetail workspace={workspace} openHref={`/prostory/${id}/otevrit`} />;
  }
  if (id === "sever-polsko") {
    // Just set up in P02–P04 (P05): the choices travel in the address.
    const setup = readSetup(query);
    const search = new URLSearchParams({ nazev: setup.name, profily: setup.networks.join(",") });
    if (setup.people.length) search.set("lide", setup.people.join(","));
    const workspace = newWorkspace(setup.name, setup.networks, setup.people);
    return <WorkspaceDetail workspace={workspace} setupQuery={search.toString()} />;
  }
  const workspace = findWorkspace(id);
  if (!workspace) notFound();
  if (workspace.current) redirect("/plan");
  return <WorkspaceDetail workspace={workspace} />;
}

export default function WorkspacePage(props: PageProps<"/prostory/[id]">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
