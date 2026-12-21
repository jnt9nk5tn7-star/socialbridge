import { Suspense } from "react";
import { setMemberSuspended } from "@/app/(app)/nastaveni/actions";
import { MemberStatusPage } from "@/components/settings/MemberStatus";
import { memberById, settingsSource } from "@/components/settings/source";

/** "N09 / Pozastavený účet" (Figma 24:2870). */
export default function Page({ params }: PageProps<"/nastaveni/uzivatele/[id]/obnovit">) {
  return <Suspense>{params.then(({ id }) => <Member id={id} />)}</Suspense>;
}

async function Member({ id }: { id: string }) {
  const [member, source] = await Promise.all([memberById(decodeURIComponent(id)), settingsSource()]);
  return (
    <MemberStatusPage
      member={member}
      action="resume"
      brand={source.brand.name}
      run={source.demo ? undefined : setMemberSuspended.bind(null, member.id, false)}
    />
  );
}
