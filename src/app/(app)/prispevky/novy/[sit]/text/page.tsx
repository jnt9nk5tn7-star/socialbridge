import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TextChoice } from "@/components/editor/TextChoice";
import { chosenText, draftVariant, variantParams } from "../variant";

export function generateStaticParams() {
  return variantParams();
}

/** "18 / Úprava varianty": only variants with prepared captions have this page. */
export default function TextPage({ params, searchParams }: PageProps<"/prispevky/novy/[sit]/text">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ sit }, query]) => {
        const { draft, variant } = draftVariant(sit);
        if (!variant.textOptions?.length) notFound();
        return <TextChoice draft={draft} variant={variant} chosen={chosenText(query)} />;
      })}
    </Suspense>
  );
}
