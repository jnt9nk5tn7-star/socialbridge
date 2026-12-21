import { CheckIcon } from "@/components/icons";
import { Btn, PageHeader, SettingsTabs } from "@/components/settings/parts";
import { PublishingRules } from "@/components/settings/PublishingRules";

/** "N10 / Schvalování a publikace" (Figma 24:2871). */
export default function PublishingPage() {
  return (
    <>
      <PageHeader
        title="Schvalování a publikace"
        subtitle="Změny se vztahují na nová zadání. Rozpracované příspěvky si ponechají původní pravidla."
        back="/nastaveni"
        actionsTop={8}
        actions={
          <Btn href="/nastaveni" tone="primary" width={148} icon={<CheckIcon size={17} />}>
            Hotovo
          </Btn>
        }
      />
      <SettingsTabs active="publikovani" />
      <PublishingRules />
    </>
  );
}
