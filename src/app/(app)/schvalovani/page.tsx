import { ApprovalQueue } from "@/components/approval/ApprovalQueue";
import { demoReviewPosts, demoTeamActivity, demoToday } from "@/lib/demo";

/** "13 / Schvalování" */
export default function ApprovalsPage() {
  return <ApprovalQueue posts={demoReviewPosts} activity={demoTeamActivity} today={demoToday} />;
}
