import { Suspense } from "react";
import { ConnectAside } from "@/components/accounts/ConnectAside";
import { ConnectError } from "@/components/accounts/ConnectError";
import { ConnectSteps } from "@/components/accounts/ConnectSteps";
import { NetworkPicker } from "@/components/accounts/NetworkPicker";
import { ACCOUNTS, TrailHeader, asNetwork, connectStart } from "@/components/accounts/parts";
import { Btn, Card } from "@/components/settings/parts";
import { accountById, settingsSource } from "@/components/settings/source";
import { findCandidate } from "@/lib/demo-settings";

type Query = Record<string, string | string[] | undefined>;

async function Picker({ query }: { query: Query }) {
  const source = await settingsSource();
  const network = asNetwork(query.pripojeno);
  const profil = typeof query.profil === "string" ? query.profil : undefined;
  if (source.demo) {
    const connected = network && { network, profile: findCandidate(network, profil) };
    return <NetworkPicker connected={connected} />;
  }
  const account = network ? await accountById(profil) : null;
  return (
    <NetworkPicker
      connected={account ? { network: account.network, profile: { id: account.id, name: account.handle } } : undefined}
      startHref={(n) => connectStart(n, source.workspaceId, `/nastaveni/site/pripojit/${n}`)}
    />
  );
}

async function Content({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, source] = await Promise.all([searchParams, settingsSource()]);
  return (
    <>
      <ConnectError query={query} />
      {!source.manager && (
        <p className="mt-[23px] rounded-[15px] bg-sand px-5 py-4 text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-amber">
          Profily připojuje vlastník nebo správce prostoru.
        </p>
      )}
      <div className="mt-[23px] flex gap-[21px]">
        <Card className="h-[615px] min-w-0 flex-1 px-[27px] pt-[26px]">
          <h2 className="text-[24px] leading-[33px] font-bold tracking-[-0.023em] text-ink">Vyber síť</h2>
          <p className="mt-[14px] text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-muted">Můžeš přidat další profil na síti, kterou už používáš.</p>
          {source.manager && <Picker query={query} />}
        </Card>
        <ConnectAside
          brand={source.brand.name}
          note={source.demo ? undefined : "Přihlášení proběhne přímo u sociální sítě."}
        />
      </div>
    </>
  );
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
      <Suspense>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
