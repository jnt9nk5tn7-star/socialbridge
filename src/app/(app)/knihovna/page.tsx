import { LibraryView } from "@/components/library/LibraryView";
import { demoLibrary, demoWorkspace } from "@/lib/demo";

export default function LibraryPage() {
  return <LibraryView view="all" items={demoLibrary} brand={demoWorkspace.name} />;
}
