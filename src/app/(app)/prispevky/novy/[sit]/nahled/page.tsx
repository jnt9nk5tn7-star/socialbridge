import { Suspense } from "react";
import { FullFormat } from "@/components/editor/FullFormat";
import { chosenText, draftVariant, variantParams } from "../variant";

export function generateStaticParams() {
  return variantParams();
}

/** "48 / Reel přes celou výšku", "49 / Fotka přes celou výšku". */
export default function FullFormatPage({ params, searchParams }: PageProps<"/prispevky/novy/[sit]/nahled">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ sit }, query]) => {
        const { draft, variant } = draftVariant(sit);
        return <FullFormat draft={draft} variant={variant} chosen={chosenText(query)} />;
      })}
    </Suspense>
  );
}
