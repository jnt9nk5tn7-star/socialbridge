import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PostRecordView } from "@/components/results/PostRecordView";
import { resultPostHref } from "@/components/results/routes";
import { getPostRecord } from "@/lib/data";
import { demoPostDetail } from "@/lib/demo";
import { demoPostRecord, demoPostResults } from "@/lib/demo-results";
import { isDemoMode, requireWorkspace } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Detail of a plan post ("30 / Východ nad ledovcem" … "38 / Víkend v údolí"). Live: the id of the card's variant. */
export default function PostPage({ params }: PageProps<"/prispevky/[id]">) {
  return <Suspense>{params.then(({ id }) => <Post id={decodeURIComponent(id)} />)}</Suspense>;
}

async function Post({ id }: { id: string }) {
  if (isDemoMode()) {
    const post = demoPostDetail(id);
    if (!post) notFound();
    // "Ráno na hřebeni" has its full result ("22 / Detail výsledku").
    const result = demoPostResults.find((item) => item.title === post.title);
    if (result) redirect(resultPostHref(result.id));
    return <PostRecordView post={demoPostRecord(post)} />;
  }

  if (!UUID.test(id)) notFound();
  const { workspace } = await requireWorkspace();
  const record = await getPostRecord({ workspaceId: workspace.id, timeZone: workspace.timeZone, variantId: id });
  if (!record) notFound();
  return <PostRecordView post={record} />;
}
