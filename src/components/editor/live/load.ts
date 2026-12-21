import "server-only";
import { notFound, redirect } from "next/navigation";
import { canEditContent, getEditorPost, listSocialAccounts } from "@/lib/data";
import { requireWorkspace } from "@/lib/session";
import { LIVE } from "./shared";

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

/**
 * The post of a live editor page (?id=), with the names its pages show. 404 when it is not the user's.
 * `edit` pages send approvers and analysts, who may not change posts, to the post's timeline (or the plan).
 */
export async function loadLivePost(query: Query, { required = true, edit = false } = {}) {
  const session = await requireWorkspace();
  const id = queryId(query);
  const post = id ? await getEditorPost(id) : null;
  if ((id || required) && (!post || post.workspaceId !== session.workspace.id)) notFound();
  if (edit && !canEditContent(session.workspace.role)) redirect(post ? LIVE.timeline(post.id) : "/plan");
  const [author, approver] = await Promise.all([personName(post?.createdBy ?? session.user.id), personName(post?.approverId ?? null)]);
  return { session, post, author: author || session.user.name, approver };
}

/** Connected profiles the post can go to. */
export async function liveAccounts(workspaceId: string) {
  const accounts = await listSocialAccounts(workspaceId);
  return accounts.map((a) => ({ id: a.id, network: a.network, name: a.name, handle: a.handle, status: a.status }));
}

