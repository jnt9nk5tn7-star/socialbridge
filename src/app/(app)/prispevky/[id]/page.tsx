import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostDetailView } from "@/components/post/PostDetailView";
import { demoPostDetail } from "@/lib/demo";

export default function PostPage({ params }: PageProps<"/prispevky/[id]">) {
  return <Suspense>{params.then(({ id }) => <Post id={id} />)}</Suspense>;
}

async function Post({ id }: { id: string }) {
  const post = demoPostDetail(decodeURIComponent(id));
  if (!post) notFound();
  return <PostDetailView post={post} />;
}
