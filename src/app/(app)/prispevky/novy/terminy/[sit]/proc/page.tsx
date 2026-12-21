import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LiveTimeAdvice } from "@/components/editor/live/LiveTimeAdvice";
import { loadLivePost, queryId } from "@/components/editor/live/load";
import { LIVE } from "@/components/editor/live/shared";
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
  const asked = queryId(query, "d");
  const date = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : post.date || todayIn(session.workspace.timeZone);
  const advice = (await getPostAdvice(post))[variant.id]?.[weekdayOf(date)];
  if (!advice) redirect(LIVE.terms(post.id));
  return <LiveTimeAdvice post={post} variantId={variant.id} date={date} advice={advice} author={author} approver={approver} />;
}
