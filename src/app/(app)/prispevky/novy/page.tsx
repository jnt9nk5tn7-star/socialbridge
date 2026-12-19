import { NewPostBrief } from "@/components/editor/NewPostBrief";
import { demoDraft, demoInspiration } from "@/lib/demo";

/** "07 / Nový příspěvek": the brief of the demo draft "Noc pod hvězdami". */
export default function NewPostPage() {
  return <NewPostBrief draft={demoDraft} inspiration={demoInspiration} />;
}
