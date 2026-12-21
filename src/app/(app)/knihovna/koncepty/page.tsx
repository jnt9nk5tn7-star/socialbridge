import { LibraryView } from "@/components/library/LibraryView";
import { demoLibrary, demoWorkspace } from "@/lib/demo";

export default function DraftsPage() {
  return <LibraryView view="drafts" items={demoLibrary} brand={demoWorkspace.name} />;
}
