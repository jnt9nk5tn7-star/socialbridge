import { Suspense } from "react";
import { ApprovalQueue } from "@/components/approval/ApprovalQueue";
import { listReviewPosts, listTeamActivity } from "@/lib/data";
import { demoReviewPosts, demoTeamActivity, demoToday } from "@/lib/demo";
import { isDemoMode, requireWorkspace, todayIn } from "@/lib/session";

/** "13 / Schvalování" */
export default function ApprovalsPage() {
  return (
    <Suspense>
      <Approvals />
    </Suspense>
  );
}

async function Approvals() {
  if (isDemoMode()) return <ApprovalQueue posts={demoReviewPosts} activity={demoTeamActivity} today={demoToday} />;
  const { workspace } = await requireWorkspace();
  const [posts, activity] = await Promise.all([listReviewPosts(workspace.id), listTeamActivity(workspace.id)]);
  return <ApprovalQueue posts={posts} activity={activity} today={todayIn(workspace.timeZone)} />;
}
