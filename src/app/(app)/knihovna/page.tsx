import { Suspense } from "react";
import { LibraryView } from "@/components/library/LibraryView";
import { canEditContent, listLibraryAssets, listLibraryItems } from "@/lib/data";
import { demoLibrary, demoWorkspace } from "@/lib/demo";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** "06 / Knihovna": the workspace's posts and uploaded media. */
export default function LibraryPage() {
  return (
    <Suspense>
      <Library />
    </Suspense>
  );
}

async function Library() {
  if (isDemoMode()) return <LibraryView view="all" items={demoLibrary} brand={demoWorkspace.name} />;
  const { workspace } = await requireWorkspace();
  const [items, assets] = await Promise.all([
    listLibraryItems({ workspaceId: workspace.id }),
    listLibraryAssets({ workspaceId: workspace.id, timeZone: workspace.timeZone }),
  ]);
  return <LibraryView view="all" items={items} assets={assets} brand={workspace.name} canUpload={canEditContent(workspace.role)} canCreate={canEditContent(workspace.role)} />;
}
