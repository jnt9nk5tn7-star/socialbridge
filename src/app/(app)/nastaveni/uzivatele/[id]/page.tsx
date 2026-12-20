import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccessForm } from "@/components/settings/AccessForm";
import { scopeOf } from "@/components/settings/invite";
import { PageHeader, SettingsTabs } from "@/components/settings/parts";
import { findMember } from "@/lib/demo-settings";

/** "N06 / Přístup člena" (Figma 24:2867): role and profiles of one member. */
export default function MemberPage({ params }: PageProps<"/nastaveni/uzivatele/[id]">) {
  return (
    <>
      <PageHeader title="Přístup člena týmu" subtitle="Úpravy se v prototypu hned promítnou do seznamu uživatelů." back="/nastaveni/uzivatele" />
      <SettingsTabs active="uzivatele" />
      <Suspense>{params.then(({ id }) => <Member id={id} />)}</Suspense>
    </>
  );
}

function Member({ id }: { id: string }) {
  const member = findMember(decodeURIComponent(id));
  if (!member || member.isMe) notFound();
  return (
    <AccessForm
      mode="member"
      person={member}
      initial={{ role: member.role, scope: scopeOf(member.networks) }}
      pauseHref={`/nastaveni/uzivatele/${member.id}/pozastavit`}
    />
  );
}
