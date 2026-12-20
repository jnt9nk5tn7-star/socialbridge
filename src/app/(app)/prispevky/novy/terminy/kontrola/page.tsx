import { Suspense } from "react";
import { LiveGo } from "@/components/editor/live/LiveGo";
import { isDemoMode } from "@/lib/session";
import { TimeReview } from "@/components/editor/TimeReview";
import { demoDraft, demoPublishPlan } from "@/lib/demo";
import { draftState } from "../../[sit]/variant";

/** "O02 / Kontrola termínů": the chosen times before the approval request. */
export default function TimeReviewPage({ searchParams }: PageProps<"/prispevky/novy/terminy/kontrola">) {
  return (
    <Suspense>
      {searchParams.then((query) => (!isDemoMode() ? <LiveGo query={query} to="terms" /> : <TimeReview draft={demoDraft} plan={demoPublishPlan} state={draftState(query)} />))}
    </Suspense>
  );
}
