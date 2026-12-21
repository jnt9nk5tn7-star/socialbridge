import { Suspense } from "react";
import { LibraryView } from "@/components/library/LibraryView";
import { canEditContent, listLibraryItems } from "@/lib/data";
import { demoLibrary, demoWorkspace } from "@/lib/demo";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** "25 / Uložené koncepty" */
export default function DraftsPage() {
  return (
    <Suspense>
      <Drafts />
    </Suspense>
  );
}

async function Drafts() {
  if (isDemoMode()) return <LibraryView view="drafts" items={demoLibrary} brand={demoWorkspace.name} />;
  const { workspace } = await requireWorkspace();
  const items = await listLibraryItems({ workspaceId: workspace.id, drafts: true });
  return <LibraryView view="drafts" items={items} brand={workspace.name} canCreate={canEditContent(workspace.role)} />;
}
