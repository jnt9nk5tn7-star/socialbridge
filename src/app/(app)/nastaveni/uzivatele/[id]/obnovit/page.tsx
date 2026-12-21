import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MemberStatusPage } from "@/components/settings/MemberStatus";
import { findMember } from "@/lib/demo-settings";

/** "N09 / Pozastavený účet" (Figma 24:2870). */
export default function Page({ params }: PageProps<"/nastaveni/uzivatele/[id]/obnovit">) {
  return <Suspense>{params.then(({ id }) => <Member id={id} />)}</Suspense>;
}

function Member({ id }: { id: string }) {
  const member = findMember(decodeURIComponent(id));
  if (!member || member.isMe) notFound();
  return <MemberStatusPage member={member} action="resume" />;
}
