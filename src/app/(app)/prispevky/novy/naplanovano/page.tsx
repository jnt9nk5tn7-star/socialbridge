import { Suspense } from "react";
import { DraftDecision } from "@/components/approval/DraftDecision";
import { LiveRequest } from "@/components/editor/live/LiveRequest";
import { loadLivePost } from "@/components/editor/live/load";
import { listApprovers } from "@/lib/data";
import { demoDraft, demoDraftApproval, demoPublishPlan } from "@/lib/demo";
import { isDemoMode } from "@/lib/session";
import { draftState } from "../[sit]/variant";

/** "12 / Termíny potvrzeny": the post is sent for approval or in the plan. */
export default function ScheduledPage({ searchParams }: PageProps<"/prispevky/novy/naplanovano">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/prispevky/novy/naplanovano">["searchParams"] }) {
  const query = await searchParams;
  if (isDemoMode()) {
    return <DraftDecision stage="approved" draft={demoDraft} plan={demoPublishPlan} approval={demoDraftApproval} state={draftState(query)} />;
  }
  const { session, post, author } = await loadLivePost(query);
  const approvers = await listApprovers(session.workspace.id);
  return <LiveRequest post={post!} author={author} approvers={approvers} canSkip={false} requiresApproval={session.workspace.requiresApproval} stage="done" />;
}
