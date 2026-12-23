import { Suspense } from "react";
import { LiveTerms } from "@/components/editor/live/LiveTerms";
import { parseTermsDraft } from "@/components/editor/live/shared";
import { loadLivePost } from "@/components/editor/live/load";
import { PublishTimes } from "@/components/editor/PublishTimes";
import { countryOf } from "@/lib/countries";
import { getPostAdvice, getPublishingSettings } from "@/lib/data";
import { demoDraft, demoPublishPlan } from "@/lib/demo";
import { isDemoMode, todayIn } from "@/lib/session";
import { draftState } from "../[sit]/variant";

/** "O01 / Výběr času vydání": "Kdy příspěvek vydat?". */
export default function PublishTimesPage({ searchParams }: PageProps<"/prispevky/novy/terminy">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/prispevky/novy/terminy">["searchParams"] }) {
  const query = await searchParams;
  if (isDemoMode()) return <PublishTimes draft={demoDraft} plan={demoPublishPlan} state={draftState(query)} />;
  const { session, post, author, approver } = await loadLivePost(query, { edit: true });
  const place = countryOf(session.workspace.countryCode);
  const draft = parseTermsDraft(query.d, query.t, post!.variants.map((v) => v.id));
  const [advice, settings] = await Promise.all([getPostAdvice(post!), getPublishingSettings(session.workspace.id)]);
  return (
    <LiveTerms
      key={`${post!.date}:${post!.variants.map((v) => v.time).join(",")}:${query.d ?? ""}:${query.t ?? ""}`}
      post={post!}
      author={author}
      approver={approver}
      today={todayIn(session.workspace.timeZone)}
      timeZoneLabel={`${place.city}, místní čas`}
      advice={advice}
      suggest={settings.rules.hint}
      draft={draft}
    />
  );
}
