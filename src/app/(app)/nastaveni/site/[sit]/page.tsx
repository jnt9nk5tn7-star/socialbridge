import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountSettings } from "@/components/accounts/AccountSettings";
import { ACCOUNTS, TrailHeader, asNetwork } from "@/components/accounts/parts";
import { Btn } from "@/components/settings/parts";
import { getTeam, mainAccount, settingsSource, upcomingPost, whenText, postLabel } from "@/components/settings/source";
import { NETWORK_LABEL } from "@/lib/domain";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/[sit]">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const [account, source, query, team] = await Promise.all([mainAccount(network), settingsSource(), searchParams, getTeam()]);
  let status = account.status;
  let connectedBy = team.find((m) => m.isMe)?.name ?? "";
  let blocked: string | undefined;
  if (source.demo) {
    status = query.pozastaveno !== undefined ? "paused" : query.obnoveno !== undefined ? "connected" : account.status;
  } else {
    connectedBy = team.find((m) => m.id === account.connectedBy)?.name ?? "Bývalý člen týmu";
    if (status === "renew") {
      const post = await upcomingPost(account);
      blocked = post?.at ? `Bez něj nemůžeme ${whenText(post.at)} vydat ${postLabel(post)}.` : "Bez něj na tento profil nic nevydáme.";
    }
  }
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
      <AccountSettings account={{ ...account, status }} connectedBy={connectedBy} timezone={source.brand.timezone} blocked={blocked} manager={source.manager} />
    </>
  );
}

/**
 * "S11–S14 / Nastavení Instagramu, Facebooku, LinkedInu a TikToku" (Figma 24:2886–24:2889).
 * In the demo ?pozastaveno shows the paused state, ?obnoveno a renewed TikTok.
 */
export default function AccountSettingsPage(props: PageProps<"/nastaveni/site/[sit]">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
