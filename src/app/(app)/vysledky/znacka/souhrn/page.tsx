import { Suspense } from "react";
import { BrandSummaryView } from "@/components/results/BrandResultsView";
import { readPeriod } from "@/components/results/routes";
import { demoBrandResults } from "@/lib/demo-results";

/** "46 / Souhrn značky"; ?obdobi=7 is "47 / Týdenní souhrn značky". */
export default function BrandSummaryPage({ searchParams }: PageProps<"/vysledky/znacka/souhrn">) {
  return <Suspense>{searchParams.then((query) => <BrandSummaryView brand={demoBrandResults[readPeriod(query.obdobi)]} />)}</Suspense>;
}
