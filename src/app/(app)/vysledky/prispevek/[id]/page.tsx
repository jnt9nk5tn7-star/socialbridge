import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostResultView } from "@/components/results/PostResultView";
import { demoPostResults } from "@/lib/demo-results";

/** "22 / Ráno na hřebeni" and the other posts opened from the results. */
export default function ResultPostPage({ params }: PageProps<"/vysledky/prispevek/[id]">) {
  return <Suspense>{params.then(({ id }) => <ResultPost id={decodeURIComponent(id)} />)}</Suspense>;
}

function ResultPost({ id }: { id: string }) {
  const result = demoPostResults.find((item) => item.id === id);
  if (!result) notFound();
  return <PostResultView result={result} />;
}
