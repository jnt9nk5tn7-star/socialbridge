import { Suspense } from "react";
import { BrandResultsView } from "@/components/results/BrandResultsView";
import { readPeriod } from "@/components/results/routes";
import { demoBrandResults } from "@/lib/demo-results";

/** "44 / Přehled sítí za 28 dní"; ?obdobi=7 is "45 / Přehled sítí za 7 dní". */
export default function BrandResultsPage({ searchParams }: PageProps<"/vysledky/znacka">) {
  return <Suspense>{searchParams.then((query) => <BrandResultsView brand={demoBrandResults[readPeriod(query.obdobi)]} />)}</Suspense>;
}
