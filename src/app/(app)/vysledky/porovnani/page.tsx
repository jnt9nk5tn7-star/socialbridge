import { Suspense } from "react";
import { CompareView } from "@/components/results/CompareView";
import { networkQuery, readNetwork, readPeriod, RESULTS, withPeriod } from "@/components/results/routes";
import { loadResults, pickNetwork } from "@/lib/data";
import { demoCompare } from "@/lib/demo-results";
import { buildCompare } from "@/lib/results/build";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** "21 / Porovnání obsahu": the best three posts of the period (?obdobi=7, ?sit=facebook). */
export default function ComparePage({ searchParams }: PageProps<"/vysledky/porovnani">) {
  return <Suspense>{searchParams.then((query) => <Compare period={readPeriod(query.obdobi)} network={readNetwork(query.sit)} />)}</Suspense>;
}

async function Compare({ period, network }: { period: ReturnType<typeof readPeriod>; network?: ReturnType<typeof readNetwork> }) {
  if (isDemoMode()) return <CompareView posts={demoCompare.posts} subtitle={demoCompare.subtitle} next={demoCompare.next} />;
  const { workspace } = await requireWorkspace();
  const { rows, networks, ctx } = await loadResults(workspace, period);
  const shown = pickNetwork(network, networks);
  const compare = buildCompare(rows, shown, period, ctx);
  return (
    <CompareView
      posts={compare.posts}
      subtitle={compare.subtitle}
      next={compare.next}
      labels={compare.labels}
      back={withPeriod(RESULTS, period, networkQuery(shown))}
    />
  );
}
