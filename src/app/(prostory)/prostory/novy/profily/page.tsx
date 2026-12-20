import { Suspense } from "react";
import { readSetup } from "@/components/workspaces/SetupShell";
import { liveSetup } from "@/components/workspaces/setupLive";
import { ProfilesStep } from "@/components/workspaces/SetupSteps";

export const metadata = { title: "Nastavení prostoru · Social Bridge" };

async function Content({ searchParams }: { searchParams: PageProps<"/prostory/novy/profily">["searchParams"] }) {
  const live = await liveSetup();
  const initial = readSetup(await searchParams, Boolean(live));
  return <ProfilesStep initial={initial} live={live} />;
}

export default function Page({ searchParams }: PageProps<"/prostory/novy/profily">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
