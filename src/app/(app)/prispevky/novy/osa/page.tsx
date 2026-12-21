import { Suspense } from "react";
import { PostTimeline } from "@/components/editor/PostTimeline";
import { demoDraft, demoPublishPlan } from "@/lib/demo";
import { LiveTimeline } from "@/components/editor/live/LiveTimeline";
import { loadLivePost } from "@/components/editor/live/load";
import { canEditContent, getPostProgress } from "@/lib/data";
import { isDemoMode } from "@/lib/session";
import { draftState } from "../[sit]/variant";

/** "O05 / Časová osa příspěvku"; a real post shows its timeline and history. */
export default function Page({ searchParams }: PageProps<"/prispevky/novy/osa">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/prispevky/novy/osa">["searchParams"] }) {
  const query = await searchParams;
  if (isDemoMode()) return <PostTimeline draft={demoDraft} plan={demoPublishPlan} state={draftState(query)} />;
  const { session, post, author, approver } = await loadLivePost(query);
  const progress = await getPostProgress(post!);
  return <LiveTimeline post={post!} author={author} approver={approver} title="Časová osa příspěvku" {...progress} canEdit={canEditContent(session.workspace.role)} />;
}
