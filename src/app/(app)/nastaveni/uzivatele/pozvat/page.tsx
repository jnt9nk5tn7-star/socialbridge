import { Suspense } from "react";
import { AccessForm } from "@/components/settings/AccessForm";
import { invitationFrom } from "@/components/settings/invite";
import { PageHeader, SettingsTabs } from "@/components/settings/parts";
import { demoInvitation } from "@/lib/demo-settings";

/** "N03 / Pozvat do týmu" (Figma 24:2864). */
export default function InvitePage({ searchParams }: PageProps<"/nastaveni/uzivatele/pozvat">) {
  return (
    <>
      <PageHeader title="Pozvat uživatele" subtitle="Zvol roli a profily pro novou členku týmu." back="/nastaveni/uzivatele" />
      <SettingsTabs active="uzivatele" />
      <Suspense fallback={<AccessForm mode="invite" person={demoInvitation} initial={demoInvitation} />}>
        {searchParams.then((query) => (
          <AccessForm mode="invite" person={demoInvitation} initial={invitationFrom(query)} />
        ))}
      </Suspense>
    </>
  );
}
