import { Suspense } from "react";
import { ReportView } from "@/components/results/ReportView";
import { readNetwork, readPeriod } from "@/components/results/routes";
import { loadResults, pickNetwork } from "@/lib/data";
import { demoReports } from "@/lib/demo-results";
import { buildReport } from "@/lib/results/build";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/** "23 / Report pro vedení"; ?obdobi=7 is "29 / Týdenní report"; ?sit=facebook for other networks. */
export default function ReportPage({ searchParams }: PageProps<"/vysledky/report">) {
  return <Suspense>{searchParams.then((query) => <Report period={readPeriod(query.obdobi)} network={readNetwork(query.sit)} />)}</Suspense>;
}

async function Report({ period, network }: { period: ReturnType<typeof readPeriod>; network?: ReturnType<typeof readNetwork> }) {
  if (isDemoMode()) return <ReportView report={demoReports[period]} />;
  const { workspace } = await requireWorkspace();
  const { rows, networks, ctx } = await loadResults(workspace, period);
  const shown = pickNetwork(network, networks);
  return <ReportView report={buildReport(rows, shown, period, ctx)} network={shown} />;
}
