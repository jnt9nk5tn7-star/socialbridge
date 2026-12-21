import { Suspense } from "react";
import { PausePage } from "@/components/accounts/PausePublishing";

/** "S15 / Pozastavit publikaci" (Figma 24:2890). */
export default function PausePublishingPage({ params }: PageProps<"/nastaveni/site/[sit]/pozastavit">) {
  return (
    <Suspense>
      <PausePage params={params} stage="confirm" />
    </Suspense>
  );
}
