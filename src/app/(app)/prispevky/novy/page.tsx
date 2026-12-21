import { Suspense } from "react";
import { LiveBrief } from "@/components/editor/live/LiveBrief";
import { liveAccounts, loadLivePost } from "@/components/editor/live/load";
import { NewPostBrief } from "@/components/editor/NewPostBrief";
import { readDraftState } from "@/components/editor/routes";
import { demoDraft, demoInspiration } from "@/lib/demo";
import { isDemoMode, todayIn } from "@/lib/session";

/** "07 / Nový příspěvek": a new post (or ?id= a saved one) on real data; the prototype's draft in DEMO_MODE. */
export default function NewPostPage({ searchParams }: PageProps<"/prispevky/novy">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/prispevky/novy">["searchParams"] }) {
  const query = await searchParams;
  if (isDemoMode()) return <NewPostBrief draft={demoDraft} inspiration={demoInspiration} state={readDraftState(demoDraft, query)} />;
  const { session, post, author, approver } = await loadLivePost(query, { required: false, edit: true });
  const accounts = await liveAccounts(session.workspace.id);
  const today = todayIn(session.workspace.timeZone);
  const date = typeof query.datum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(query.datum) && query.datum >= today ? query.datum : today;
  return (
    <LiveBrief
      key={post?.id ?? "new"}
      post={post}
      accounts={accounts.filter((a) => a.status !== "revoked")}
      workspaceName={session.workspace.name}
      author={author}
      approver={approver}
      today={date}
      minDate={today}
    />
  );
}
