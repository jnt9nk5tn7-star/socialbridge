import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublicationDay } from "@/components/editor/PublicationDay";
import { PUBLICATION_SLUG, type PublicationStage } from "@/components/editor/routes";
import { demoDraft } from "@/lib/demo";
import { draftState } from "../../[sit]/variant";

const STAGES = Object.entries(PUBLICATION_SLUG) as [PublicationStage, string][];

export function generateStaticParams() {
  return STAGES.map(([, slug]) => ({ krok: slug ? [slug] : undefined }));
}

/**
 * "O06, O07, O09, O10 / Den vydání": the publication day of the demo draft, from the first
 * network's confirmation to a missing one and the check before trying again.
 */
export default function PublicationDayPage({ params, searchParams }: PageProps<"/prispevky/novy/vydani/[[...krok]]">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ krok }, query]) => {
        const slug = krok?.join("/") ?? "";
        const stage = STAGES.find(([, value]) => value === slug)?.[0];
        if (!stage) notFound();
        return <PublicationDay draft={demoDraft} state={draftState(query)} stage={stage} />;
      })}
    </Suspense>
  );
}
