import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountSettings } from "@/components/accounts/AccountSettings";
import { ACCOUNTS, TrailHeader, asNetwork } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { NETWORK_LABEL } from "@/lib/domain";
import { findAccount } from "@/lib/demo-settings";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/[sit]">) {
  const network = asNetwork((await params).sit);
  const account = network && findAccount(network);
  if (!network || !account) notFound();
  const query = await searchParams;
  const status = query.pozastaveno !== undefined ? "paused" : query.obnoveno !== undefined ? "connected" : account.status;
  return (
    <>
      <TrailHeader
        trail={[{ label: "Nastavení", href: "/nastaveni" }, { label: "Sítě a účty", href: ACCOUNTS }, { label: NETWORK_LABEL[network] }]}
        title="Správa účtu"
        actionsTop={44}
        actions={
          <Btn href={ACCOUNTS} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Sítě a účty"}</span>
          </Btn>
        }
      />
      <AccountSettings account={{ ...account, status }} />
    </>
  );
}

/**
 * "S11–S14 / Nastavení Instagramu, Facebooku, LinkedInu a TikToku" (Figma 24:2886–24:2889).
 * ?pozastaveno shows the paused state, ?obnoveno a renewed TikTok.
 */
export default function AccountSettingsPage(props: PageProps<"/nastaveni/site/[sit]">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
