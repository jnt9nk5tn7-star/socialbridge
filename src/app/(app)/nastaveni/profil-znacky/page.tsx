import { CheckIcon } from "@/components/icons";
import { BrandProfile } from "@/components/settings/BrandProfile";
import { Btn, PageHeader, SettingsTabs } from "@/components/settings/parts";
import { demoBrand } from "@/lib/demo-settings";

/** "N12 / Profil značky" (Figma 24:2873). */
export default function BrandProfilePage() {
  return (
    <>
      <PageHeader
        title="Profil značky"
        subtitle={`${demoBrand.name}   /   Společný výchozí styl nových příspěvků`}
        back="/nastaveni"
        actionsTop={8}
        actions={
          <Btn href="/nastaveni" tone="primary" width={148} icon={<CheckIcon size={17} />}>
            Hotovo
          </Btn>
        }
      />
      <SettingsTabs active="profil" />
      <BrandProfile />
    </>
  );
}
