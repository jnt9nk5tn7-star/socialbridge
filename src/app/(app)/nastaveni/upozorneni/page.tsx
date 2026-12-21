import { CheckIcon } from "@/components/icons";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { Btn, PageHeader, SettingsTabs } from "@/components/settings/parts";

/** "N11 / Moje upozornění" (Figma 24:2872). */
export default function NotificationsPage() {
  return (
    <>
      <PageHeader
        title="Moje upozornění"
        subtitle="Jakub Čech   /   Nastavení platí pouze pro tvůj účet."
        back="/nastaveni"
        actionsTop={8}
        actions={
          <Btn href="/nastaveni" tone="primary" width={148} icon={<CheckIcon size={17} />}>
            Hotovo
          </Btn>
        }
      />
      <SettingsTabs active="upozorneni" />
      <NotificationSettings />
    </>
  );
}
