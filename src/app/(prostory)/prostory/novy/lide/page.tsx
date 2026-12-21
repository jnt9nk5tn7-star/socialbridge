import { Suspense } from "react";
import { readSetup } from "@/components/workspaces/SetupShell";
import { liveSetup } from "@/components/workspaces/setupLive";
import { PeopleStep } from "@/components/workspaces/SetupSteps";

export const metadata = { title: "Nastavení prostoru · Social Bridge" };

async function Content({ searchParams }: { searchParams: PageProps<"/prostory/novy/lide">["searchParams"] }) {
  const live = await liveSetup();
  const initial = readSetup(await searchParams, Boolean(live));
  return <PeopleStep initial={initial} live={live} />;
}

export default function Page({ searchParams }: PageProps<"/prostory/novy/lide">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
