import { Suspense } from "react";
import { DraftDecision } from "@/components/approval/DraftDecision";
import { LiveRequest } from "@/components/editor/live/LiveRequest";
import { loadLivePost } from "@/components/editor/live/load";
import { listApprovers } from "@/lib/data";
import { demoDraft, demoDraftApproval, demoPublishPlan } from "@/lib/demo";
import { isDemoMode } from "@/lib/session";
import { draftState } from "../[sit]/variant";

/** "10 / Žádost o schválení": the post with its texts and times goes to the approver. */
export default function ApprovalRequestPage({ searchParams }: PageProps<"/prispevky/novy/schvaleni">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/prispevky/novy/schvaleni">["searchParams"] }) {
  const query = await searchParams;
  if (isDemoMode()) {
    return <DraftDecision stage="request" draft={demoDraft} plan={demoPublishPlan} approval={demoDraftApproval} state={draftState(query)} />;
  }
  const { session, post, author } = await loadLivePost(query, { edit: true });
  // Nobody approves their own post.
  const approvers = (await listApprovers(session.workspace.id)).filter((a) => a.id !== session.user.id);
  const sent = post!.state !== "draft" && post!.state !== "changes_requested";
  return (
    <LiveRequest
      post={post!}
      author={author}
      approvers={approvers}
      canSkip={!session.workspace.requiresApproval || session.workspace.role === "owner" || session.workspace.role === "admin"}
      requiresApproval={session.workspace.requiresApproval}
      stage={sent ? "done" : "request"}
    />
  );
}
