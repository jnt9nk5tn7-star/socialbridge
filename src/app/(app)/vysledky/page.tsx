import { Suspense } from "react";
import { NetworkResultsView } from "@/components/results/NetworkResultsView";
import { readChartMetric, readPeriod } from "@/components/results/routes";
import { demoNetworkResults } from "@/lib/demo-results";

/** "19 / Výsledky" with ?obdobi=7 ("28", "43") and ?metrika=ulozeni ("20", "43"). */
export default function ResultsPage({ searchParams }: PageProps<"/vysledky">) {
  return (
    <Suspense>
      {searchParams.then((query) => (
        <NetworkResultsView results={demoNetworkResults[readPeriod(query.obdobi)]} metric={readChartMetric(query.metrika)} />
      ))}
    </Suspense>
  );
}
