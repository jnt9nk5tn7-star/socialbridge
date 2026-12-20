import { Suspense } from "react";
import { PostTimeline } from "@/components/editor/PostTimeline";
import { demoDraft, demoPublishPlan } from "@/lib/demo";
import { draftState } from "../[sit]/variant";

/** "O05 / Časová osa příspěvku": the demo draft from the brief to its results. */
export default function PostTimelinePage({ searchParams }: PageProps<"/prispevky/novy/osa">) {
  return (
    <Suspense>
      {searchParams.then((query) => <PostTimeline draft={demoDraft} plan={demoPublishPlan} state={draftState(query)} />)}
    </Suspense>
  );
}
