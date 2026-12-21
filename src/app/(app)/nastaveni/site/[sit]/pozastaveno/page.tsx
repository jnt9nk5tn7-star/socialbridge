import { Suspense } from "react";
import { PausePage } from "@/components/accounts/PausePublishing";

/** "S16 / Publikace pozastavena" (Figma 24:2891). */
export default function PublishingPausedPage({ params }: PageProps<"/nastaveni/site/[sit]/pozastaveno">) {
  return (
    <Suspense>
      <PausePage params={params} stage="paused" />
    </Suspense>
  );
}
