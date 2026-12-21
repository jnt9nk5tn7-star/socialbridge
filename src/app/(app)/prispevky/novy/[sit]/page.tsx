import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LiveVariant } from "@/components/editor/live/LiveVariant";
import { loadLivePost, queryId } from "@/components/editor/live/load";
import { LIVE } from "@/components/editor/live/shared";
import { VariantEditor } from "@/components/editor/VariantEditor";
import { aiTextsEnabled } from "@/lib/ai/captions";
import { isDemoMode } from "@/lib/session";
import { draftState, draftVariant, variantParams } from "./variant";

export function generateStaticParams() {
  return variantParams();
}

/** "08 / Instagram · Reel", "09 / LinkedIn · Fotka". */
export default function VariantPage({ params, searchParams }: PageProps<"/prispevky/novy/[sit]">) {
  return (
    <Suspense>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<"/prispevky/novy/[sit]">) {
  const [{ sit }, query] = await Promise.all([params, searchParams]);
  if (isDemoMode()) {
    const { draft, variant } = draftVariant(sit);
    return <VariantEditor draft={draft} variant={variant} state={draftState(query)} />;
  }
  const { post, author, approver } = await loadLivePost(query, { edit: true });
  if (!post) notFound();
  const wanted = queryId(query, "v");
  const variant = post.variants.find((v) => v.id === wanted) ?? post.variants.find((v) => v.network === sit);
  if (!variant) redirect(LIVE.brief(post.id));
  return <LiveVariant key={`${variant.id}:${variant.caption}`} post={post} variantId={variant.id} author={author} approver={approver} aiTexts={aiTextsEnabled()} />;
}
