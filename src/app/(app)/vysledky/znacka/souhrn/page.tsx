import { Suspense } from "react";
import { BrandSummaryView } from "@/components/results/BrandResultsView";
import { readPeriod } from "@/components/results/routes";
import { loadResults } from "@/lib/data";
import { demoBrandResults } from "@/lib/demo-results";
import { buildBrandResults } from "@/lib/results/build";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** "46 / Souhrn značky"; ?obdobi=7 is "47 / Týdenní souhrn značky". */
export default function BrandSummaryPage({ searchParams }: PageProps<"/vysledky/znacka/souhrn">) {
  return <Suspense>{searchParams.then((query) => <Summary period={readPeriod(query.obdobi)} />)}</Suspense>;
}

async function Summary({ period }: { period: ReturnType<typeof readPeriod> }) {
  if (isDemoMode()) return <BrandSummaryView brand={demoBrandResults[period]} />;
  const { workspace } = await requireWorkspace();
  const { rows, networks, ctx } = await loadResults(workspace, period);
  return (
    <BrandSummaryView brand={buildBrandResults(rows, networks, period, ctx)} name={workspace.name} short={workspace.name} />
  );
}
