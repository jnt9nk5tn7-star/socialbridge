import { Suspense } from "react";
import { PublicationResult } from "@/components/editor/PublicationResult";
import { demoDraft, demoPublicationReview, demoPublishPlan } from "@/lib/demo";
import { LiveTimeline } from "@/components/editor/live/LiveTimeline";
import { loadLivePost } from "@/components/editor/live/load";
import { canEditContent, getPostProgress } from "@/lib/data";
import { isDemoMode } from "@/lib/session";
import { draftState } from "../[sit]/variant";

/** "O08 / Výsledek po 72 hodinách"; a real post shows its timeline and history. */
export default function Page({ searchParams }: PageProps<"/prispevky/novy/vysledek">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/prispevky/novy/vysledek">["searchParams"] }) {
  const query = await searchParams;
  if (isDemoMode()) return <PublicationResult draft={demoDraft} plan={demoPublishPlan} review={demoPublicationReview} state={draftState(query)} />;
  const { session, post, author, approver } = await loadLivePost(query);
  const progress = await getPostProgress(post!);
  return <LiveTimeline post={post!} author={author} approver={approver} title="Výsledek příspěvku" {...progress} canEdit={canEditContent(session.workspace.role)} />;
}
