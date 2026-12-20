import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { confirmConnection } from "@/app/(app)/nastaveni/actions";
import { AccessScope } from "@/components/accounts/AccessScope";
import { ConnectSteps } from "@/components/accounts/ConnectSteps";
import { ACCOUNTS, CONNECT, TrailHeader, asNetwork } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { accountById, settingsSource } from "@/components/settings/source";
import { pendingCandidates } from "@/lib/connectors/oauth";
import { findCandidate } from "@/lib/demo-settings";
import { createServiceClient } from "@/lib/supabase/service";

const LIVE_NOTE = "Připojení samo nic nepublikuje. Rozsah přístupu můžeš později změnit ve správě profilu.";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/pripojit/[sit]/opravneni">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const [query, source] = await Promise.all([searchParams, settingsSource()]);
  const profil = typeof query.profil === "string" ? query.profil : undefined;
  if (source.demo) {
    const candidate = findCandidate(network, profil);
    return <AccessScope network={network} profile={candidate.id} handle={candidate.name} />;
  }

  // A profile connected right after sign-in (the network offered only one).
  const ucet = typeof query.ucet === "string" ? query.ucet : undefined;
  if (ucet) {
    const account = await accountById(ucet);
    if (!account || account.network !== network) notFound();
    return (
      <AccessScope
        network={network}
        profile={account.id}
        handle={account.handle}
        brand={source.brand.name}
        note={LIVE_NOTE}
        backHref={`/nastaveni/site/pripojit`}
        confirm={confirmConnection.bind(null, { network, accountId: account.id })}
      />
    );
  }

  const state = typeof query.connect === "string" ? query.connect : null;
  if (!state || !profil) redirect(`${CONNECT}/${network}`);
  let candidate;
  try {
    const pending = await pendingCandidates(createServiceClient(), state, source.userId);
    candidate = pending.candidates.find((c) => `${c.network}:${c.externalId}` === profil);
  } catch {
    redirect(`${ACCOUNTS}?connect_error=auth_expired&network=${network}`);
  }
  if (!candidate) redirect(`${CONNECT}/${network}?connect=${state}`);
  const handle = (network === "instagram" || network === "tiktok") && candidate.handle ? (candidate.handle.startsWith("@") ? candidate.handle : `@${candidate.handle}`) : candidate.name;
  return (
    <AccessScope
      network={network}
      profile={profil}
      handle={handle}
      brand={source.brand.name}
      note={LIVE_NOTE}
      backHref={`${CONNECT}/${network}?connect=${state}`}
      confirm={confirmConnection.bind(null, { network, state, profile: profil })}
    />
  );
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
