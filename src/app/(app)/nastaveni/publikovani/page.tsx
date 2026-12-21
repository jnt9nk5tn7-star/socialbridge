import { Suspense } from "react";
import { savePublishing } from "@/app/(app)/nastaveni/actions";
import { CheckIcon } from "@/components/icons";
import { Btn, PageHeader, SettingsTabs } from "@/components/settings/parts";
import { PublishingRules } from "@/components/settings/PublishingRules";
import { settingsSource } from "@/components/settings/source";
import { getPublishingSettings } from "@/lib/data";
import { requireWorkspace } from "@/lib/session";

async function Content() {
  const source = await settingsSource();
  if (source.demo) return <PublishingRules />;
  const [settings, { workspace }] = await Promise.all([getPublishingSettings(source.workspaceId), requireWorkspace()]);
  return (
    <PublishingRules
      initial={{ ...settings, rules: { required: workspace.requiresApproval, ...settings.rules } }}
      save={source.manager ? savePublishing : undefined}
      example="Podívej se, jak se doporučení liší pro jednotlivé sítě při plánování nového příspěvku."
    />
  );
}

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
      <Suspense>
        <Content />
      </Suspense>
    </>
  );
}
