import { Suspense } from "react";
import { ConnectAside } from "@/components/accounts/ConnectAside";
import { ConnectSteps } from "@/components/accounts/ConnectSteps";
import { NetworkPicker } from "@/components/accounts/NetworkPicker";
import { ACCOUNTS, TrailHeader, asNetwork } from "@/components/accounts/parts";
import { Btn, Card } from "@/components/settings/parts";
import { findCandidate } from "@/lib/demo-settings";

async function Picker({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pripojeno, profil } = await searchParams;
  const network = asNetwork(pripojeno);
  const connected = network && { network, profile: findCandidate(network, typeof profil === "string" ? profil : undefined) };
  return <NetworkPicker connected={connected} />;
}

/** "S02 / Připojit další účet" (Figma 24:2877). ?pripojeno=<síť>&profil= shows a profile just added. */
export default function ConnectPage({ searchParams }: PageProps<"/nastaveni/site/pripojit">) {
  return (
    <>
      <TrailHeader
        trail={[{ label: "Nastavení", href: "/nastaveni" }, { label: "Sítě a účty", href: ACCOUNTS }, { label: "Nový účet" }]}
        title="Připojit další účet"
        actionsTop={44}
        actions={
          <Btn href={ACCOUNTS} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Sítě a účty"}</span>
          </Btn>
        }
      />
      <ConnectSteps current={0} />
      <div className="mt-[23px] flex gap-[21px]">
        <Card className="h-[615px] w-[843px] shrink-0 px-[27px] pt-[26px]">
          <h2 className="text-[24px] leading-[33px] font-bold tracking-[-0.023em] text-ink">Vyber síť</h2>
          <p className="mt-[14px] text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-muted">Můžeš přidat další profil na síti, kterou už používáš.</p>
          <Suspense>
            <Picker searchParams={searchParams} />
          </Suspense>
        </Card>
        <ConnectAside />
      </div>
    </>
  );
}
