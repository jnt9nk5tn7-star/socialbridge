import { Suspense } from "react";
import { RenewPage } from "@/components/accounts/RenewAccess";

/** "S09 / Obnovení přístupu" (Figma 24:2884), reached from the renewal banners. */
export default function RenewAccessPage({ params, searchParams }: PageProps<"/nastaveni/site/[sit]/obnovit">) {
  return (
    <Suspense>
      <RenewPage params={params} searchParams={searchParams} renewed={false} />
    </Suspense>
  );
}
