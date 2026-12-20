import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LiveGo } from "@/components/editor/live/LiveGo";
import { isDemoMode } from "@/lib/session";
import { TextCompare } from "@/components/editor/TextCompare";
import { demoDraft } from "@/lib/demo";
import { draftState } from "../../[sit]/variant";

/** "O12 / Porovnání textů": the caption versions of the variant that has them. */
export default function TextComparePage({ searchParams }: PageProps<"/prispevky/novy/historie/texty">) {
  const variant = demoDraft.variants.find((item) => item.textOptions?.length);
  if (!variant) notFound();
  return (
    <Suspense>
      {searchParams.then((query) => (!isDemoMode() ? <LiveGo query={query} to="variant" /> : <TextCompare draft={demoDraft} variant={variant} state={draftState(query)} />))}
    </Suspense>
  );
}
