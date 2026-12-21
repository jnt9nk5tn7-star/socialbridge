import { Suspense } from "react";
import { AccessBanner } from "@/components/accounts/AccessBanner";
import { AccountsList } from "@/components/accounts/AccountsList";
import { ConnectError } from "@/components/accounts/ConnectError";
import { CONNECT, TrailHeader } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { blockedText, getAccounts, settingsSource, upcomingPost } from "@/components/settings/source";
import { NETWORKS, type Network } from "@/lib/domain";
import type { SocialAccount } from "@/lib/domain-settings";
import { addedAccount } from "@/lib/demo-settings";

type Query = Record<string, string | string[] | undefined>;

const network = (value: Query[string]) => (NETWORKS as readonly string[]).includes(value as string) ? (value as Network) : undefined;

/**
 * The demo list as the prototype's flows leave it: ?obnoveno=tiktok after renewing (S10),
 * ?pripojeno=<síť>&profil=&rozsah= after connecting another profile (S08), ?pozastaveno=<síť> after pausing
 * publishing (S16).
 */
function demoAccountsFor(list: SocialAccount[], query: Query): SocialAccount[] {
  const renewed = network(query.obnoveno);
  const paused = network(query.pozastaveno);
  const added = network(query.pripojeno);
  const next = list.map((a) =>
    a.network === renewed ? { ...a, status: "connected" as const } : a.network === paused ? { ...a, status: "paused" as const } : a,
  );
  return added ? [...next, addedAccount(added, typeof query.profil === "string" ? query.profil : undefined, query.rozsah === "vysledky")] : next;
}

async function Content({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, source, stored] = await Promise.all([searchParams, settingsSource(), getAccounts()]);
  const accounts = source.demo ? demoAccountsFor(stored, query) : stored;
  const renewed = network(query.obnoveno);
  const banner = accounts.find((a) => a.status === "renew") ?? (renewed ? accounts.find((a) => a.network === renewed && a.primary) : undefined);
  const post = banner && banner.status === "renew" ? await upcomingPost(banner) : null;
  return (
    <>
      <ConnectError query={query} />
      {banner && (
        <AccessBanner
          network={banner.network}
          handle={banner.handle}
          renewed={banner.status !== "renew"}
          blocked={blockedText(post)}
          keeps={source.demo ? undefined : "Naplánované příspěvky zůstávají ve frontě."}
        />
      )}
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
          <Suspense>
            <ConnectButton />
          </Suspense>
        }
      />
      <Suspense>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** "+ Připojit účet": only the owner and admins connect profiles. */
async function ConnectButton() {
  if (!(await settingsSource()).manager) return null;
  return (
    <Btn href={CONNECT} tone="primary" height={46} width={209}>
      <span className="whitespace-pre">{"+   Připojit účet"}</span>
    </Btn>
  );
}
