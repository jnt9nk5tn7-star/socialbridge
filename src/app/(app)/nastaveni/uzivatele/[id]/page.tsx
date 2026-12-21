import { Suspense } from "react";
import { saveMemberAccess } from "@/app/(app)/nastaveni/actions";
import { AccessForm } from "@/components/settings/AccessForm";
import { scopeOf } from "@/components/settings/invite";
import { PageHeader, SettingsTabs } from "@/components/settings/parts";
import { getAccounts, memberById, settingsSource } from "@/components/settings/source";

/** "N06 / Přístup člena" (Figma 24:2867): role and profiles of one member. */
export default function MemberPage({ params }: PageProps<"/nastaveni/uzivatele/[id]">) {
  return (
    <>
      <Suspense fallback={<PageHeader title="Přístup člena týmu" subtitle="" back="/nastaveni/uzivatele" />}>
        <Header />
      </Suspense>
      <SettingsTabs active="uzivatele" />
      <Suspense>{params.then(({ id }) => <Member id={id} />)}</Suspense>
    </>
  );
}

async function Header() {
  const source = await settingsSource();
  return (
    <PageHeader
      title="Přístup člena týmu"
      subtitle={source.demo ? "Úpravy se v prototypu hned promítnou do seznamu uživatelů." : `${source.brand.name}   /   Role a profily, se kterými člen pracuje`}
      back="/nastaveni/uzivatele"
    />
  );
}

async function Member({ id }: { id: string }) {
  const [member, source, accounts] = await Promise.all([memberById(decodeURIComponent(id)), settingsSource(), getAccounts()]);
  return (
    <AccessForm
      mode="member"
      person={member}
      brand={source.brand.name}
      live={!source.demo}
      networks={source.demo ? undefined : [...new Set(accounts.map((a) => a.network))]}
      initial={{ role: member.role, scope: scopeOf(member.networks) }}
      pauseHref={`/nastaveni/uzivatele/${member.id}/${member.status === "paused" ? "obnovit" : "pozastavit"}`}
      save={source.demo ? undefined : saveMemberAccess.bind(null, member.id)}
    />
  );
}
