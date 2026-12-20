import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ConnectSteps } from "@/components/accounts/ConnectSteps";
import { ProfileAside, ProfilePicker } from "@/components/accounts/ProfilePicker";
import { ACCOUNTS, CONNECT, TrailHeader, asNetwork, connectHref, connectStart } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { getAccounts, settingsSource } from "@/components/settings/source";
import { pendingCandidates } from "@/lib/connectors/oauth";
import { NETWORK_LABEL, type Network } from "@/lib/domain";
import type { ProfileCandidate, Tone } from "@/lib/domain-settings";
import { findAccount, profileCandidates } from "@/lib/demo-settings";
import { initialsOfName } from "@/lib/data";
import { createServiceClient } from "@/lib/supabase/service";

const KIND: Record<Network, string> = {
  instagram: "Firemní profil",
  facebook: "Stránka",
  linkedin: "Firemní stránka",
  tiktok: "Profil značky",
};

const TONES: Tone[] = ["mint", "lilac", "sand", "hint"];

/** The profiles the network offered after sign-in (?connect=<state>), or straight on when it offered one. */
async function LivePicker({ network, query }: { network: Network; query: Record<string, string | string[] | undefined> }) {
  const source = await settingsSource();
  const accounts = await getAccounts();
  const back = `${CONNECT}/${network}`;

  if (query.connected !== undefined) {
    // One profile was offered and is already connected: the newest one of this network.
    const newest = accounts.filter((a) => a.network === network).sort((a, b) => (b.connectedAt ?? "").localeCompare(a.connectedAt ?? ""))[0];
    if (newest) redirect(`${connectHref(network, "opravneni")}?ucet=${newest.id}`);
  }
  const state = typeof query.connect === "string" ? query.connect : null;
  if (!state) redirect(connectStart(network, source.workspaceId, back));

  let offered: Awaited<ReturnType<typeof pendingCandidates>>["candidates"];
  try {
    offered = (await pendingCandidates(createServiceClient(), state, source.userId)).candidates;
  } catch {
    redirect(`${ACCOUNTS}?connect_error=auth_expired&network=${network}`);
  }
  const connected = new Set(accounts.map((a) => `${a.network}:${a.externalId}`));
  const candidates: ProfileCandidate[] = offered
    .filter((c) => c.network === network && !connected.has(`${c.network}:${c.externalId}`))
    .map((c, i) => {
      const name = (network === "instagram" || network === "tiktok") && c.handle ? (c.handle.startsWith("@") ? c.handle : `@${c.handle}`) : c.name;
      return { id: `${c.network}:${c.externalId}`, name, initials: initialsOfName(c.name), tone: TONES[i % TONES.length], detail: `${KIND[network]}   /   ${c.name}` };
    });
  const current = accounts.find((a) => a.network === network && a.primary);
  return (
    <>
      <ProfilePicker
        network={network}
        brand={source.brand.name}
        candidates={candidates}
        current={current}
        hrefFor={(c) => `${connectHref(network, "opravneni")}?${new URLSearchParams({ connect: state, profil: c.id })}`}
      />
      <ProfileAside
        network={network}
        note={`Vidíš profily, které spravuješ na ${NETWORK_LABEL[network]}u. Vyber ten, který patří značce ${source.brand.name}.`}
        safety="Přihlášení proběhlo přímo u sítě. Social Bridge si heslo neukládá, jen přístup k vybranému profilu."
      />
    </>
  );
}

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/pripojit/[sit]">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const [source, query] = await Promise.all([settingsSource(), searchParams]);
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
        {source.demo ? (
          <>
            <ProfilePicker
              network={network}
              brand={source.brand.name}
              candidates={profileCandidates(network)}
              current={findAccount(network)}
              hrefFor={(c) => connectHref(network, "opravneni", { profil: c.id })}
            />
            <ProfileAside network={network} />
          </>
        ) : (
          <LivePicker network={network} query={query} />
        )}
      </div>
    </>
  );
}

/** "S03–S06 / Výběr profilu" for Instagram, Facebook, LinkedIn and TikTok (Figma 24:2878–24:2881). */
export default function PickProfilePage(props: PageProps<"/nastaveni/site/pripojit/[sit]">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
