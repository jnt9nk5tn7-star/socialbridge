import { Suspense } from "react";
import { readSetup } from "@/components/workspaces/SetupShell";
import { NameStep } from "@/components/workspaces/SetupSteps";

export const metadata = { title: "Nastavení prostoru · Social Bridge" };

async function Content({ searchParams }: { searchParams: PageProps<"/prostory/novy">["searchParams"] }) {
  const initial = readSetup(await searchParams);
  return <NameStep initial={initial} />;
}

export default function Page({ searchParams }: PageProps<"/prostory/novy">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
