import { Suspense } from "react";
import { AccessBanner } from "@/components/accounts/AccessBanner";
import { AccountsList } from "@/components/accounts/AccountsList";
import { CONNECT, TrailHeader } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { NETWORKS, type Network } from "@/lib/domain";
import type { SocialAccount } from "@/lib/domain-settings";
import { addedAccount, demoAccounts } from "@/lib/demo-settings";

type Query = Record<string, string | string[] | undefined>;

const network = (value: Query[string]) => (NETWORKS as readonly string[]).includes(value as string) ? (value as Network) : undefined;

/**
 * The list as the prototype's flows leave it: ?obnoveno=tiktok after renewing (S10),
 * ?pripojeno=<síť>&profil=&rozsah= after connecting another profile (S08), ?pozastaveno=<síť> after pausing
 * publishing (S16) and ?odpojeno=<síť> after disconnecting (S19).
 */
function accountsFor(query: Query): SocialAccount[] {
  const renewed = network(query.obnoveno);
  const paused = network(query.pozastaveno);
  const removed = network(query.odpojeno);
  const added = network(query.pripojeno);
  const list = demoAccounts
    .filter((a) => a.network !== removed)
    .map((a) => (a.network === renewed ? { ...a, status: "connected" as const } : a.network === paused ? { ...a, status: "paused" as const } : a));
  return added ? [...list, addedAccount(added, typeof query.profil === "string" ? query.profil : undefined, query.rozsah === "vysledky")] : list;
}

async function Content({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const accounts = accountsFor(query);
  const tiktok = accounts.find((a) => a.network === "tiktok" && a.primary);
  return (
    <>
      {tiktok && <AccessBanner renewed={tiktok.status !== "renew"} />}
      <AccountsList accounts={accounts} />
    </>
  );
}

/** "S01 / Sítě a účty" (Figma 24:2876). */
export default function AccountsPage({ searchParams }: PageProps<"/nastaveni/site">) {
  return (
    <>
      <TrailHeader
        trail={[{ label: "Nastavení", href: "/nastaveni" }, { label: "Sítě a účty" }]}
        title="Sítě a účty"
        actions={
          <Btn href={CONNECT} tone="primary" height={46} width={209} >
            <span className="whitespace-pre">{"+   Připojit účet"}</span>
          </Btn>
        }
      />
      <Suspense>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
