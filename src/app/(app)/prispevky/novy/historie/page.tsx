import { Suspense } from "react";
import { EditHistory } from "@/components/editor/EditHistory";
import { demoDraft, demoDraftHistory } from "@/lib/demo";
import { LiveTimeline } from "@/components/editor/live/LiveTimeline";
import { loadLivePost } from "@/components/editor/live/load";
import { canEditContent, getPostProgress } from "@/lib/data";
import { isDemoMode } from "@/lib/session";
import { draftState } from "../[sit]/variant";

/** "O11 / Historie verzí"; a real post shows its timeline and history. */
export default function Page({ searchParams }: PageProps<"/prispevky/novy/historie">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/prispevky/novy/historie">["searchParams"] }) {
  const query = await searchParams;
  if (isDemoMode()) return <EditHistory draft={demoDraft} changes={demoDraftHistory} state={draftState(query)} />;
  const { session, post, author, approver } = await loadLivePost(query);
  const progress = await getPostProgress(post!);
  return <LiveTimeline post={post!} author={author} approver={approver} title="Historie úprav" {...progress} canEdit={canEditContent(session.workspace.role)} />;
}
