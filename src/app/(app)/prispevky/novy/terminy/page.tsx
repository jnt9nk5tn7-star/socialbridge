import { Suspense } from "react";
import { PublishTimes } from "@/components/editor/PublishTimes";
import { demoDraft, demoPublishPlan } from "@/lib/demo";
import { draftState } from "../[sit]/variant";

/** "O01 / Výběr času vydání": "Kdy příspěvek vydat?" for the demo draft. */
export default function PublishTimesPage({ searchParams }: PageProps<"/prispevky/novy/terminy">) {
  return (
    <Suspense>
      {searchParams.then((query) => (
        <PublishTimes draft={demoDraft} plan={demoPublishPlan} state={draftState(query)} />
      ))}
    </Suspense>
  );
}
