import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccessScope } from "@/components/accounts/AccessScope";
import { ConnectSteps } from "@/components/accounts/ConnectSteps";
import { ACCOUNTS, CONNECT, TrailHeader, asNetwork } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { findCandidate } from "@/lib/demo-settings";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/pripojit/[sit]/opravneni">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const { profil } = await searchParams;
  const candidate = findCandidate(network, typeof profil === "string" ? profil : undefined);
  return <AccessScope network={network} profile={candidate.id} handle={candidate.name} />;
}

/** "S07 / Rozsah přístupu" (Figma 24:2882): ?profil= is the profile picked in S03–S06. */
export default function AccessScopePage(props: PageProps<"/nastaveni/site/pripojit/[sit]/opravneni">) {
  return (
    <>
      <TrailHeader
        trail={[
          { label: "Nastavení", href: "/nastaveni" },
          { label: "Sítě a účty", href: ACCOUNTS },
          { label: "Nový účet   /   Oprávnění" },
        ]}
        title="Nastavit oprávnění"
        actionsTop={44}
        actions={
          <Btn href={CONNECT} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Změnit síť"}</span>
          </Btn>
        }
      />
      <ConnectSteps current={2} />
      <Suspense>
        <Content {...props} />
      </Suspense>
    </>
  );
}
