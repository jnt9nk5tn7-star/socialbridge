import { Suspense } from "react";
import { VariantEditor } from "@/components/editor/VariantEditor";
import { chosenText, draftVariant, variantParams } from "./variant";

export function generateStaticParams() {
  return variantParams();
}

/** "08 / Instagram · Reel", "09 / LinkedIn · Fotka". */
export default function VariantPage({ params, searchParams }: PageProps<"/prispevky/novy/[sit]">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ sit }, query]) => {
        const { draft, variant } = draftVariant(sit);
        return <VariantEditor draft={draft} variant={variant} chosen={chosenText(query)} />;
      })}
    </Suspense>
  );
}
