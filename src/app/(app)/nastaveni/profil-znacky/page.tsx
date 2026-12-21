import { Suspense } from "react";
import { saveBrandProfile } from "@/app/(app)/nastaveni/actions";
import { CheckIcon } from "@/components/icons";
import { BrandProfile } from "@/components/settings/BrandProfile";
import { BrandSubtitle } from "@/components/settings/BrandSubtitle";
import { networkList } from "@/components/settings/format";
import { Btn, PageHeader, SettingsTabs } from "@/components/settings/parts";
import { getAccounts, settingsSource } from "@/components/settings/source";
import { getBrandStyle } from "@/lib/data";
import { NETWORKS } from "@/lib/domain";

async function Content() {
  const source = await settingsSource();
  if (source.demo) return <BrandProfile brand={source.brand} />;
  const [style, accounts] = await Promise.all([getBrandStyle(source.workspaceId), getAccounts()]);
  const networks = NETWORKS.filter((n) => accounts.some((a) => a.network === n));
  return (
    <BrandProfile
      brand={source.brand}
      initial={style}
      networks={networks.length ? networkList(networks) : "Zatím žádný připojený profil"}
      save={source.manager ? saveBrandProfile : undefined}
    />
  );
}

/** "N12 / Profil značky" (Figma 24:2873). */
export default function BrandProfilePage() {
  return (
    <>
      <PageHeader
        title="Profil značky"
        subtitle={<BrandSubtitle text="Společný výchozí styl nových příspěvků" />}
        back="/nastaveni"
        actionsTop={8}
        actions={
          <Btn href="/nastaveni" tone="primary" width={148} icon={<CheckIcon size={17} />}>
            Hotovo
          </Btn>
        }
      />
      <SettingsTabs active="profil" />
      <Suspense>
        <Content />
      </Suspense>
    </>
  );
}
