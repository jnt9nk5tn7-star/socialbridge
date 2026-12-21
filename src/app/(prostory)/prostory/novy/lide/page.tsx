import { Suspense } from "react";
import { readSetup } from "@/components/workspaces/SetupShell";
import { PeopleStep } from "@/components/workspaces/SetupSteps";

export const metadata = { title: "Nastavení prostoru · Social Bridge" };

async function Content({ searchParams }: { searchParams: PageProps<"/prostory/novy/lide">["searchParams"] }) {
  const initial = readSetup(await searchParams);
  return <PeopleStep initial={initial} />;
}

export default function Page({ searchParams }: PageProps<"/prostory/novy/lide">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
