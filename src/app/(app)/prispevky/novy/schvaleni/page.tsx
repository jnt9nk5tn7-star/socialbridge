import { Suspense } from "react";
import { DraftDecision } from "@/components/approval/DraftDecision";
import { demoDraft, demoDraftApproval, demoPublishPlan } from "@/lib/demo";
import { draftState } from "../[sit]/variant";

/** "10 / Žádost o schválení": the draft with its chosen texts and times goes to the approver. */
export default function ApprovalRequestPage({ searchParams }: PageProps<"/prispevky/novy/schvaleni">) {
  return (
    <Suspense>
      {searchParams.then((query) => (
        <DraftDecision stage="request" draft={demoDraft} plan={demoPublishPlan} approval={demoDraftApproval} state={draftState(query)} />
      ))}
    </Suspense>
  );
}
