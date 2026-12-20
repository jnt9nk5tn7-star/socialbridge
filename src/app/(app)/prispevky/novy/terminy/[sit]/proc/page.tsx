import { Suspense } from "react";
import { TimeAdvice } from "@/components/editor/TimeAdvice";
import { demoPublishPlan } from "@/lib/demo";
import { draftState, draftVariant, variantParams } from "../../../[sit]/variant";

export function generateStaticParams() {
  return variantParams();
}

/** "O03 / Proč zveřejnit Reel v 19:00", "O04 / Proč zveřejnit fotku v 9:00". */
export default function TimeAdvicePage({ params, searchParams }: PageProps<"/prispevky/novy/terminy/[sit]/proc">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ sit }, query]) => {
        const { draft, variant } = draftVariant(sit);
        return <TimeAdvice draft={draft} variant={variant} plan={demoPublishPlan} state={draftState(query)} />;
      })}
    </Suspense>
  );
}
