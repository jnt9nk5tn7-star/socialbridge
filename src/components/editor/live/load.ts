import "server-only";
import { notFound } from "next/navigation";
import { getEditorPost, listSocialAccounts } from "@/lib/data";
import { requireWorkspace } from "@/lib/session";

type Query = Record<string, string | string[] | undefined>;

export function queryId(query: Query, key = "id") {
  const value = query[key];
  return typeof value === "string" ? value : undefined;
}

async function personName(id: string | null) {
  if (!id) return "";
  const { createClient } = await import("@/lib/supabase/server");
  const c = await createClient();
  const { data } = await c.from("profiles").select("full_name").eq("id", id).maybeSingle();
  return data?.full_name?.trim() ?? "";
}

/** The post of a live editor page (?id=), with the names its pages show. 404 when it is not the user's. */
export async function loadLivePost(query: Query, { required = true } = {}) {
  const session = await requireWorkspace();
  const id = queryId(query);
  const post = id ? await getEditorPost(id) : null;
  if ((id || required) && (!post || post.workspaceId !== session.workspace.id)) notFound();
  const [author, approver] = await Promise.all([personName(post?.createdBy ?? session.user.id), personName(post?.approverId ?? null)]);
  return { session, post, author: author || session.user.name, approver };
}

/** Connected profiles the post can go to. */
export async function liveAccounts(workspaceId: string) {
  const accounts = await listSocialAccounts(workspaceId);
  return accounts.map((a) => ({ id: a.id, network: a.network, name: a.name, handle: a.handle, status: a.status }));
}

