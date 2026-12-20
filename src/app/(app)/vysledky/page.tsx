import { Suspense } from "react";
import { NetworkResultsView } from "@/components/results/NetworkResultsView";
import { readChartMetric, readNetwork, readPeriod } from "@/components/results/routes";
import { loadResults, pickNetwork } from "@/lib/data";
import { demoNetworkResults } from "@/lib/demo-results";
import type { ChartMetric, ResultPeriod } from "@/lib/domain-results";
import { buildNetworkResults } from "@/lib/results/build";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** "19 / Výsledky" with ?obdobi=7 ("28", "43"), ?metrika=ulozeni ("20", "43") and ?sit=facebook for other networks. */
export default function ResultsPage({ searchParams }: PageProps<"/vysledky">) {
  return (
    <Suspense>
      {searchParams.then((query) => (
        <Results period={readPeriod(query.obdobi)} metric={readChartMetric(query.metrika)} network={readNetwork(query.sit)} />
      ))}
    </Suspense>
  );
}

async function Results({ period, metric, network }: { period: ResultPeriod; metric: ChartMetric; network?: ReturnType<typeof readNetwork> }) {
  if (isDemoMode()) return <NetworkResultsView results={demoNetworkResults[period]} metric={metric} />;
  const { workspace } = await requireWorkspace();
  const { rows, networks, ctx } = await loadResults(workspace, period);
  const shown = pickNetwork(network, networks);
  const results = buildNetworkResults(rows, shown, period, ctx, networks.includes(shown));
  return <NetworkResultsView results={results} metric={metric} />;
}
