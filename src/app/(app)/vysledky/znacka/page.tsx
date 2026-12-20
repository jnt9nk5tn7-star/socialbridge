import { Suspense } from "react";
import { BrandResultsView } from "@/components/results/BrandResultsView";
import { readPeriod } from "@/components/results/routes";
import { loadResults } from "@/lib/data";
import { demoBrandResults } from "@/lib/demo-results";
import { buildBrandResults } from "@/lib/results/build";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** "44 / Přehled sítí za 28 dní"; ?obdobi=7 is "45 / Přehled sítí za 7 dní". */
export default function BrandResultsPage({ searchParams }: PageProps<"/vysledky/znacka">) {
  return <Suspense>{searchParams.then((query) => <Brand period={readPeriod(query.obdobi)} />)}</Suspense>;
}

async function Brand({ period }: { period: ReturnType<typeof readPeriod> }) {
  if (isDemoMode()) return <BrandResultsView brand={demoBrandResults[period]} />;
  const { workspace } = await requireWorkspace();
  const { rows, networks, ctx } = await loadResults(workspace, period);
  return <BrandResultsView brand={buildBrandResults(rows, networks, period, ctx)} name={workspace.name} />;
}
