import { Suspense } from "react";
import { InviteForm } from "@/components/settings/InviteForm";
import { invitationFrom } from "@/components/settings/invite";
import { PageHeader, SettingsTabs } from "@/components/settings/parts";
import { demoInvitation } from "@/lib/demo-settings";

/** "N03 / Pozvat do týmu" (Figma 24:2864). */
export default function InvitePage({ searchParams }: PageProps<"/nastaveni/uzivatele/pozvat">) {
  return (
    <>
      <PageHeader title="Pozvat uživatele" subtitle="Zvol roli a profily pro novou členku týmu." back="/nastaveni/uzivatele" />
      <SettingsTabs active="uzivatele" />
      <Suspense fallback={<InviteForm initial={demoInvitation} />}>
        {searchParams.then((query) => (
          <InviteForm initial={invitationFrom(query)} />
        ))}
      </Suspense>
    </>
  );
}
