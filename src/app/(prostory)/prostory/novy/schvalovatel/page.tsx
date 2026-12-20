import { Suspense } from "react";
import { ApproverAccess } from "@/components/workspaces/ApproverAccess";
import { readSetup, setupHref } from "@/components/workspaces/SetupShell";

export const metadata = { title: "Přístup schvalovatele · Social Bridge" };

async function Content({ searchParams }: { searchParams: PageProps<"/prostory/novy/schvalovatel">["searchParams"] }) {
  const setup = readSetup(await searchParams);
  return <ApproverAccess workspaceName={setup.name} back={setupHref("/lide", setup)} />;
}

export default function ApproverPage({ searchParams }: PageProps<"/prostory/novy/schvalovatel">) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
