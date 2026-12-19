import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostRecordView } from "@/components/results/PostRecordView";
import { PostResultView } from "@/components/results/PostResultView";
import { RESULTS } from "@/components/results/routes";
import { demoPostRecords, demoPostResults } from "@/lib/demo-results";

/** "22 / Ráno na hřebeni"; "39 / Podzim v údolí" and "40 / První cesta na stěnu" from "Vybrané Reels". */
export default function ResultPostPage({ params }: PageProps<"/vysledky/prispevek/[id]">) {
  return <Suspense>{params.then(({ id }) => <ResultPost id={decodeURIComponent(id)} />)}</Suspense>;
}

function ResultPost({ id }: { id: string }) {
  const result = demoPostResults.find((item) => item.id === id);
  if (result) return <PostResultView result={result} />;
  const record = demoPostRecords.find((item) => item.slug === id);
  if (!record) notFound();
  return <PostRecordView post={record} fallback={RESULTS} />;
}
