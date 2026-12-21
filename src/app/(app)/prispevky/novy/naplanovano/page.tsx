import { Suspense } from "react";
import { DraftDecision } from "@/components/approval/DraftDecision";
import { demoDraft, demoDraftApproval, demoPublishPlan } from "@/lib/demo";
import { draftState } from "../[sit]/variant";

/** "12 / Termíny potvrzeny": both variants approved and in the plan. */
export default function ScheduledPage({ searchParams }: PageProps<"/prispevky/novy/naplanovano">) {
  return (
    <Suspense>
      {searchParams.then((query) => (
        <DraftDecision stage="approved" draft={demoDraft} plan={demoPublishPlan} approval={demoDraftApproval} state={draftState(query)} />
      ))}
    </Suspense>
  );
}
