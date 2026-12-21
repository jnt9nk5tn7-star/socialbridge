import { Suspense } from "react";
import { RenewPage } from "@/components/accounts/RenewAccess";

/** "S09 / Obnovení přístupu" (Figma 24:2884), reached from the renewal banners. */
export default function RenewAccessPage({ params }: PageProps<"/nastaveni/site/[sit]/obnovit">) {
  return (
    <Suspense>
      <RenewPage params={params} renewed={false} />
    </Suspense>
  );
}
