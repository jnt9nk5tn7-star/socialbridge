import { Suspense } from "react";
import { AccessForm } from "@/components/settings/AccessForm";
import { invitationFrom } from "@/components/settings/invite";
import { PageHeader, SettingsTabs } from "@/components/settings/parts";
import { getAccounts, settingsSource } from "@/components/settings/source";

async function Form({ searchParams }: { searchParams: PageProps<"/nastaveni/uzivatele/pozvat">["searchParams"] }) {
  const [query, source, accounts] = await Promise.all([searchParams, settingsSource(), getAccounts()]);
  const invitation = invitationFrom(query, !source.demo);
  const networks = source.demo ? undefined : [...new Set(accounts.map((a) => a.network))];
  return <AccessForm mode="invite" person={invitation} initial={invitation} brand={source.brand.name} live={!source.demo} networks={networks} />;
}

/** "N03 / Pozvat do týmu" (Figma 24:2864). */
export default function InvitePage({ searchParams }: PageProps<"/nastaveni/uzivatele/pozvat">) {
  return (
    <>
      <PageHeader title="Pozvat uživatele" subtitle="Zvol roli a profily, se kterými bude pozvaný člověk pracovat." back="/nastaveni/uzivatele" />
      <SettingsTabs active="uzivatele" />
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </>
  );
}
