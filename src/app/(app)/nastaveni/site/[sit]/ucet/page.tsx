import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ManageAccount } from "@/components/accounts/ManageAccount";
import { ACCOUNTS, TrailHeader, asNetwork } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { addedAccount } from "@/lib/demo-settings";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/[sit]/ucet">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const { profil, rozsah } = await searchParams;
  return <ManageAccount account={addedAccount(network, typeof profil === "string" ? profil : undefined, rozsah === "vysledky")} />;
}

/** "S17 / Správa přidaného účtu" (Figma 24:2892): ?profil= is the extra profile. */
export default function ManageAccountPage(props: PageProps<"/nastaveni/site/[sit]/ucet">) {
  return (
    <>
      <TrailHeader
        trail={[{ label: "Nastavení", href: "/nastaveni" }, { label: "Sítě a účty", href: ACCOUNTS }, { label: "Připojený profil" }]}
        title="Správa dalšího účtu"
        actionsTop={44}
        actions={
          <Btn href={ACCOUNTS} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Sítě a účty"}</span>
          </Btn>
        }
      />
      <Suspense>
        <Content {...props} />
      </Suspense>
    </>
  );
}
