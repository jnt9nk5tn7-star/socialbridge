import { Suspense } from "react";
import { NetworkResultsView } from "@/components/results/NetworkResultsView";
import { readChartMetric, readNetwork, readPeriod } from "@/components/results/routes";
import { canManage, loadResults, pickNetwork } from "@/lib/data";
import { DesktopOnly, PhoneOnly } from "@/components/layout/Responsive";
import { PrimaryButton } from "@/components/ui/Button";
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
  // Results of disconnected profiles stay: the empty state is only for a workspace with nothing to show.
  if (!networks.length && !rows.length) return <NoProfiles manager={canManage(workspace.role)} />;
  // With every profile disconnected, the networks that still have results stay selectable.
  const available = networks.length ? networks : [...new Set(rows.map((r) => r.network))];
  const shown = pickNetwork(network, available);
  const results = buildNetworkResults(rows, shown, period, ctx, networks.includes(shown));
  return <NetworkResultsView results={results} metric={metric} />;
}

/** Before any profile is connected there is nothing to measure: no empty charts, one way forward. */
function NoProfiles({ manager }: { manager: boolean }) {
  return (
    <>
      <PhoneOnly>
        <NoProfilesBody manager={manager} />
      </PhoneOnly>
      <DesktopOnly>
        <NoProfilesBody manager={manager} />
      </DesktopOnly>
    </>
  );
}

function NoProfilesBody({ manager }: { manager: boolean }) {
  return (
    <>
      <h1 className="mt-[29px] text-[34px] max-md:mt-0 max-md:text-[26px] max-md:leading-[34px] leading-[46px] font-bold tracking-[-0.038em] text-ink">Výsledky</h1>
      <section className="mt-6 flex flex-col items-start gap-3 rounded-[18px] border border-line bg-paper px-7 py-8">
        <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Zatím není připojený žádný profil</h2>
        <p className="max-w-[640px] text-[15px] leading-[22px] font-medium text-text">
          Výsledky se začnou sbírat po připojení firemního profilu a vydání prvního příspěvku. Úplná čísla odečítáme 72 hodin po vydání.
        </p>
        <PrimaryButton href={manager ? "/nastaveni/site/pripojit" : "/nastaveni/site"} className="mt-2 w-[200px]">
          {manager ? "Připojit profil" : "Sítě a účty"}
        </PrimaryButton>
      </section>
    </>
  );
}
