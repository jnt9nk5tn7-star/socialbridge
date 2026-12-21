import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DraftDecision } from "@/components/approval/DraftDecision";
import { NetworkDecision, type NetworkStage } from "@/components/approval/NetworkDecision";
import { PostReview, type ReviewStage } from "@/components/approval/PostReview";
import { demoDraft, demoDraftApproval, demoPublishPlan, demoReviewPosts } from "@/lib/demo";
import { LiveReview } from "@/components/approval/LiveReview";
import { getEditorPost, getReviewState } from "@/lib/data";
import { isDemoMode, requireWorkspace } from "@/lib/session";
import { draftState } from "../../../prispevky/novy/[sit]/variant";

async function personName(id: string | null) {
  if (!id) return "";
  const { createClient } = await import("@/lib/supabase/server");
  const { data } = await (await createClient()).from("profiles").select("full_name").eq("id", id).maybeSingle();
  return data?.full_name?.trim() ?? "";
}

/** A post in the approval queue on real data: every step of the prototype lands on the same decision page. */
async function Live({ id }: { id: string }) {
  const session = await requireWorkspace();
  const post = await getEditorPost(decodeURIComponent(id));
  if (!post || post.workspaceId !== session.workspace.id) notFound();
  const [{ round, manual }, author, approver] = await Promise.all([getReviewState(post), personName(post.createdBy), personName(post.approverId)]);
  const canDecide = ["owner", "admin", "approver"].includes(session.workspace.role);
  const canEdit = ["owner", "admin", "editor", "publisher"].includes(session.workspace.role);
  return <LiveReview post={post} author={author} approver={approver} round={round} manual={manual} canDecide={canDecide} canEdit={canEdit} />;
}

/** Steps under a draft with variants: deciding network by network (53–55). */
const DRAFT_STEPS: Record<string, NetworkStage> = {
  "po-sitich": "decide",
  "po-sitich/castecne": "partial",
  "po-sitich/nova-verze": "revised",
};

/** Steps under a single post: returning it (15, 16), approving it (17), confirming a manual one (27). */
const POST_STEPS: Record<string, ReviewStage> = { vratit: "return", vraceno: "returned", schvaleno: "approved" };
const MANUAL_STEPS: Record<string, ReviewStage> = { potvrzeno: "confirmed" };

export function generateStaticParams() {
  return [
    ...[undefined, ...Object.keys(DRAFT_STEPS)].map((step) => ({ id: demoDraft.id, krok: step?.split("/") })),
    ...demoReviewPosts.flatMap((post) =>
      [undefined, ...Object.keys(post.manual ? MANUAL_STEPS : POST_STEPS)].map((step) => ({ id: post.id, krok: step ? [step] : undefined })),
    ),
  ];
}

/**
 * A decision in "Schvalování": both variants of a draft (11) and its per-network steps
 * (53–55), or a single post (14–17) and a manual post's confirmation (26, 27).
 */
export default function ReviewPage({ params, searchParams }: PageProps<"/schvalovani/[id]/[[...krok]]">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ id, krok }, query]) => {
        if (!isDemoMode()) return <Live id={id} />;
        const step = krok?.join("/");

        if (id === demoDraft.id) {
          const state = draftState(query);
          if (step === undefined) {
            return <DraftDecision stage="review" draft={demoDraft} plan={demoPublishPlan} approval={demoDraftApproval} state={state} />;
          }
          const stage = DRAFT_STEPS[step];
          if (!stage) notFound();
          return <NetworkDecision stage={stage} draft={demoDraft} approval={demoDraftApproval} state={state} />;
        }

        const post = demoReviewPosts.find((item) => item.id === id);
        if (!post) notFound();
        const stage = step === undefined ? (post.manual ? "confirm" : "review") : (post.manual ? MANUAL_STEPS : POST_STEPS)[step];
        if (!stage) notFound();
        return <PostReview post={post} stage={stage} />;
      })}
    </Suspense>
  );
}
