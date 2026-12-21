import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LiveTimeAdvice } from "@/components/editor/live/LiveTimeAdvice";
import { loadLivePost, queryId } from "@/components/editor/live/load";
import { LIVE, parseTermsDraft } from "@/components/editor/live/shared";
import { TimeAdvice } from "@/components/editor/TimeAdvice";
import { getPostAdvice, weekdayOf } from "@/lib/data";
import { demoPublishPlan } from "@/lib/demo";
import { isDemoMode, todayIn } from "@/lib/session";
import { draftState, draftVariant, variantParams } from "../../../[sit]/variant";

export function generateStaticParams() {
  return variantParams();
}

/** "O03 / Proč zveřejnit Reel v 19:00", "O04 / Proč zveřejnit fotku v 9:00". */
export default function TimeAdvicePage({ params, searchParams }: PageProps<"/prispevky/novy/terminy/[sit]/proc">) {
  return (
    <Suspense>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<"/prispevky/novy/terminy/[sit]/proc">) {
  const [{ sit }, query] = await Promise.all([params, searchParams]);
  if (isDemoMode()) {
    const { draft, variant } = draftVariant(sit);
    return <TimeAdvice draft={draft} variant={variant} plan={demoPublishPlan} state={draftState(query)} />;
  }
  const { session, post, author, approver } = await loadLivePost(query, { edit: true });
  if (!post) notFound();
  const wanted = queryId(query, "v");
  const variant = post.variants.find((v) => v.id === wanted) ?? post.variants.find((v) => v.network === sit);
  if (!variant) redirect(LIVE.terms(post.id));
  const fallback = post.date && post.date >= todayIn(session.workspace.timeZone) ? post.date : todayIn(session.workspace.timeZone);
  const asked = parseTermsDraft(queryId(query, "d"), queryId(query, "t"), post.variants.map((v) => v.id));
  const draft = {
    date: asked?.date ?? fallback,
    times: Object.fromEntries(post.variants.map((v) => [v.id, asked?.times[v.id] || v.time || "09:00"])),
  };
  const date = draft.date;
  const advice = (await getPostAdvice(post))[variant.id]?.[weekdayOf(date)];
  if (!advice) redirect(LIVE.terms(post.id));
  return <LiveTimeAdvice post={post} variantId={variant.id} draft={draft} advice={advice} author={author} approver={approver} />;
}
