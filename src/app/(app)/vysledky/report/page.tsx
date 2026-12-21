import { Suspense } from "react";
import { ReportView } from "@/components/results/ReportView";
import { readPeriod } from "@/components/results/routes";
import { demoReports } from "@/lib/demo-results";

/** "23 / Report pro vedení"; ?obdobi=7 is "29 / Týdenní report". */
export default function ReportPage({ searchParams }: PageProps<"/vysledky/report">) {
  return <Suspense>{searchParams.then((query) => <ReportView report={demoReports[readPeriod(query.obdobi)]} />)}</Suspense>;
}
