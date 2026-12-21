import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LiveTextChoice } from "@/components/editor/live/LiveTextChoice";
import { loadLivePost, queryId } from "@/components/editor/live/load";
import { LIVE } from "@/components/editor/live/shared";
import { TextChoice } from "@/components/editor/TextChoice";
import { aiTextsEnabled } from "@/lib/ai/captions";
import { isDemoMode } from "@/lib/session";
import { draftState, draftVariant, variantParams } from "../variant";

export function generateStaticParams() {
  return variantParams();
}

/** "18 / Úprava varianty": versions of the variant's caption to choose from. */
export default function TextPage({ params, searchParams }: PageProps<"/prispevky/novy/[sit]/text">) {
  return (
    <Suspense>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<"/prispevky/novy/[sit]/text">) {
  const [{ sit }, query] = await Promise.all([params, searchParams]);
  if (isDemoMode()) {
    const { draft, variant } = draftVariant(sit);
    if (!variant.textOptions?.length) notFound();
    return <TextChoice draft={draft} variant={variant} state={draftState(query)} />;
  }
  const { post, author, approver } = await loadLivePost(query, { edit: true });
  if (!post) notFound();
  const wanted = queryId(query, "v");
  const variant = post.variants.find((v) => v.id === wanted) ?? post.variants.find((v) => v.network === sit);
  if (!variant) redirect(LIVE.brief(post.id));
  return <LiveTextChoice key={variant.id} post={post} variantId={variant.id} author={author} approver={approver} aiTexts={aiTextsEnabled()} />;
}
