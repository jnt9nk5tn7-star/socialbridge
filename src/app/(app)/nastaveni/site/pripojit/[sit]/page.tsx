import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConnectSteps } from "@/components/accounts/ConnectSteps";
import { ProfileAside, ProfilePicker } from "@/components/accounts/ProfilePicker";
import { ACCOUNTS, CONNECT, TrailHeader, asNetwork } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { NETWORK_LABEL } from "@/lib/domain";

async function Content({ params }: { params: Promise<{ sit: string }> }) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  return (
    <>
      <TrailHeader
        trail={[
          { label: "Nastavení", href: "/nastaveni" },
          { label: "Sítě a účty", href: ACCOUNTS },
          { label: `Nový účet   /   ${NETWORK_LABEL[network]}` },
        ]}
        title="Vybrat profil"
        actionsTop={44}
        actions={
          <Btn href={CONNECT} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Změnit síť"}</span>
          </Btn>
        }
      />
      <ConnectSteps current={1} />
      <div className="mt-6 flex gap-[22px]">
        <ProfilePicker network={network} />
        <ProfileAside network={network} />
      </div>
    </>
  );
}

/** "S03–S06 / Výběr profilu" for Instagram, Facebook, LinkedIn and TikTok (Figma 24:2878–24:2881). */
export default function PickProfilePage({ params }: PageProps<"/nastaveni/site/pripojit/[sit]">) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}
