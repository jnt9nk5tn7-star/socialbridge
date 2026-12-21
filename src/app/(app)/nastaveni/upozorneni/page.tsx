import { Suspense } from "react";
import { saveNotifications } from "@/app/(app)/nastaveni/actions";
import { CheckIcon } from "@/components/icons";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { Btn, PageHeader, SettingsTabs } from "@/components/settings/parts";
import { settingsSource } from "@/components/settings/source";
import { getNotificationEvents, getPublishingSettings } from "@/lib/data";

const REMINDER: Record<string, string> = { "1": "1 hodinu předem", "4": "4 hodiny předem", "24": "Den předem" };

async function Subtitle() {
  const source = await settingsSource();
  return <>{`${source.userName}   /   Nastavení platí pouze pro tvůj účet.`}</>;
}

async function Content() {
  const source = await settingsSource();
  if (source.demo) return <NotificationSettings />;
  const [events, publishing] = await Promise.all([
    getNotificationEvents(source.workspaceId, source.userId),
    getPublishingSettings(source.workspaceId),
  ]);
  return <NotificationSettings initial={events} save={saveNotifications} reminder={REMINDER[publishing.remind]} />;
}

/** "N11 / Moje upozornění" (Figma 24:2872). */
export default function NotificationsPage() {
  return (
    <>
      <PageHeader
        title="Moje upozornění"
        subtitle={
          <Suspense fallback="Nastavení platí pouze pro tvůj účet.">
            <Subtitle />
          </Suspense>
        }
        back="/nastaveni"
        actionsTop={8}
        actions={
          <Btn href="/nastaveni" tone="primary" width={148} icon={<CheckIcon size={17} />}>
            Hotovo
          </Btn>
        }
      />
      <SettingsTabs active="upozorneni" />
      <Suspense>
        <Content />
      </Suspense>
    </>
  );
}
