import { Suspense } from "react";
import { LiveGo } from "@/components/editor/live/LiveGo";
import { isDemoMode } from "@/lib/session";
import { ReleaseTime } from "@/components/editor/ReleaseTime";
import { demoPublishPlan } from "@/lib/demo";
import { draftState, draftVariant, variantParams } from "../../[sit]/variant";

export function generateStaticParams() {
  return variantParams();
}

/** "41 / Čas na Instagramu", "42 / Čas na LinkedInu". */
export default function ReleaseTimePage({ params, searchParams }: PageProps<"/prispevky/novy/terminy/[sit]">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ sit }, query]) => {
        if (!isDemoMode()) return <LiveGo query={query} to="terms" network={sit} />;

        const { draft, variant } = draftVariant(sit);
        return <ReleaseTime draft={draft} variant={variant} plan={demoPublishPlan} state={draftState(query)} />;
      })}
    </Suspense>
  );
}
