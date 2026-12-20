import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LiveGo } from "@/components/editor/live/LiveGo";
import { isDemoMode } from "@/lib/session";
import { TextChoice } from "@/components/editor/TextChoice";
import { draftState, draftVariant, variantParams } from "../variant";

export function generateStaticParams() {
  return variantParams();
}

/** "18 / Úprava varianty": only variants with prepared captions have this page. */
export default function TextPage({ params, searchParams }: PageProps<"/prispevky/novy/[sit]/text">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ sit }, query]) => {
        if (!isDemoMode()) return <LiveGo query={query} to="variant" network={sit} />;

        const { draft, variant } = draftVariant(sit);
        if (!variant.textOptions?.length) notFound();
        return <TextChoice draft={draft} variant={variant} state={draftState(query)} />;
      })}
    </Suspense>
  );
}
