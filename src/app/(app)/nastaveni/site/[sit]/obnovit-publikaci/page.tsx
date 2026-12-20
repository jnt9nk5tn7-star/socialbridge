import { Suspense } from "react";
import { PausePage } from "@/components/accounts/PausePublishing";

/** "S20 / Obnovit publikaci" (Figma 24:2895). */
export default function ResumePublishingPage({ params }: PageProps<"/nastaveni/site/[sit]/obnovit-publikaci">) {
  return (
    <Suspense>
      <PausePage params={params} stage="resume" />
    </Suspense>
  );
}
