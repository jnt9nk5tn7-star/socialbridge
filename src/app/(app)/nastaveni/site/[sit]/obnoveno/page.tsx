import { Suspense } from "react";
import { RenewPage } from "@/components/accounts/RenewAccess";

/** "S10 / Přístup obnoven" (Figma 24:2885). */
export default function RenewedPage({ params, searchParams }: PageProps<"/nastaveni/site/[sit]/obnoveno">) {
  return (
    <Suspense>
      <RenewPage params={params} searchParams={searchParams} renewed />
    </Suspense>
  );
}
