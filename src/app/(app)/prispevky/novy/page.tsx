import { Suspense } from "react";
import { NewPostBrief } from "@/components/editor/NewPostBrief";
import { readDraftState } from "@/components/editor/routes";
import { demoDraft, demoInspiration } from "@/lib/demo";

/** "07 / Nový příspěvek": the brief of the demo draft "Noc pod hvězdami". */
export default function NewPostPage({ searchParams }: PageProps<"/prispevky/novy">) {
  return (
    <Suspense>
      {searchParams.then((query) => (
        <NewPostBrief draft={demoDraft} inspiration={demoInspiration} state={readDraftState(demoDraft, query)} />
      ))}
    </Suspense>
  );
}
