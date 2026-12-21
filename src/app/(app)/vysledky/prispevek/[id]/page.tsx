import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostRecordView } from "@/components/results/PostRecordView";
import { PostResultView } from "@/components/results/PostResultView";
import { networkQuery, RESULTS, RESULTS_COMPARE, withPeriod } from "@/components/results/routes";
import { getPostRecord, listResultRows } from "@/lib/data";
import { demoPostRecords, demoPostResults } from "@/lib/demo-results";
import { buildPostResult } from "@/lib/results/build";
import { addDaysKey } from "@/lib/results/format";
import { isDemoMode, requireWorkspace, todayIn } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "22 / Ráno na hřebeni"; "39 / Podzim v údolí" and "40 / První cesta na stěnu" from "Vybrané Reels". Live: a publication's id. */
export default function ResultPostPage({ params }: PageProps<"/vysledky/prispevek/[id]">) {
  return <Suspense>{params.then(({ id }) => <ResultPost id={decodeURIComponent(id)} />)}</Suspense>;
}

async function ResultPost({ id }: { id: string }) {
  if (isDemoMode()) {
    const result = demoPostResults.find((item) => item.id === id);
    if (result) return <PostResultView result={result} />;
    const record = demoPostRecords.find((item) => item.slug === id);
    if (!record) notFound();
    return <PostRecordView post={record} fallback={RESULTS} />;
  }

  if (!UUID.test(id)) notFound();
  const { workspace } = await requireWorkspace();
  const record = await getPostRecord({ workspaceId: workspace.id, timeZone: workspace.timeZone, publicationId: id });
  if (!record) notFound();
  const back = withPeriod(RESULTS, "28", networkQuery(record.network));

  // The full result (preview, benchmark) is drawn for Instagram, as in the prototype; other networks show the record.
  if (record.network === "instagram" && record.publicationId) {
    const today = todayIn(workspace.timeZone);
    const rows = await listResultRows({
      workspaceId: workspace.id,
      timeZone: workspace.timeZone,
      from: addDaysKey(today, -180),
      to: today,
      network: "instagram",
    });
    const row = rows.find((item) => item.publicationId === id);
    if (row?.metrics) {
      const result = buildPostResult(row, rows, { brand: workspace.name, today }, new Date());
      return <PostResultView result={result} compare={withPeriod(RESULTS_COMPARE, "28", networkQuery(record.network))} />;
    }
  }
  return <PostRecordView post={record} fallback={back} />;
}
