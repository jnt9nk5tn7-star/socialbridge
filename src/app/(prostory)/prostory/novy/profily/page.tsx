import { Suspense } from "react";
import { readSetup } from "@/components/workspaces/SetupShell";
import { ProfilesStep } from "@/components/workspaces/SetupSteps";

export const metadata = { title: "Nastavení prostoru · Social Bridge" };

async function Content({ searchParams }: { searchParams: PageProps<"/prostory/novy/profily">["searchParams"] }) {
  const initial = readSetup(await searchParams);
  return <ProfilesStep initial={initial} />;
}

export default function Page({ searchParams }: PageProps<"/prostory/novy/profily">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
