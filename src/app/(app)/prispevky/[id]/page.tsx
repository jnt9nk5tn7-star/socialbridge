import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PostRecordView } from "@/components/results/PostRecordView";
import { resultPostHref } from "@/components/results/routes";
import { demoPostDetail } from "@/lib/demo";
import { demoPostRecord, demoPostResults } from "@/lib/demo-results";

/** Detail of a plan post ("30 / Východ nad ledovcem" … "38 / Víkend v údolí"). */
export default function PostPage({ params }: PageProps<"/prispevky/[id]">) {
  return <Suspense>{params.then(({ id }) => <Post id={id} />)}</Suspense>;
}

async function Post({ id }: { id: string }) {
  const post = demoPostDetail(decodeURIComponent(id));
  if (!post) notFound();
  // "Ráno na hřebeni" has its full result ("22 / Detail výsledku").
  const result = demoPostResults.find((item) => item.title === post.title);
  if (result) redirect(resultPostHref(result.id));
  return <PostRecordView post={demoPostRecord(post)} />;
}
