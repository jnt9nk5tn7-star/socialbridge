import { Suspense } from "react";
import { PublicationResult } from "@/components/editor/PublicationResult";
import { demoDraft, demoPublicationReview, demoPublishPlan } from "@/lib/demo";
import { draftState } from "../[sit]/variant";

/** "O08 / Výsledek po 72 hodinách": the modelled results of the demo draft's variants. */
export default function PublicationResultPage({ searchParams }: PageProps<"/prispevky/novy/vysledek">) {
  return (
    <Suspense>
      {searchParams.then((query) => (
        <PublicationResult draft={demoDraft} plan={demoPublishPlan} review={demoPublicationReview} state={draftState(query)} />
      ))}
    </Suspense>
  );
}
