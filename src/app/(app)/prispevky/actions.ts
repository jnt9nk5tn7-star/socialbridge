"use server";

import { redirect } from "next/navigation";
import {
  createMediaUpload,
  getEditorPost,
  registerMediaAsset,
  saveBrief,
  saveTimes,
  saveVariant,
  schedulePost,
  setApprover,
  submitForApproval,
  type BriefInput,
} from "@/lib/data";
import type { PostFormatValue } from "@/lib/supabase/database.types";
import { requireWorkspace } from "@/lib/session";

type Result = { error: string } | void;

function failure(e: unknown, text: string): { error: string } {
  console.error(e);
  return { error: text };
}

/** Upload step 1: a signed URL in the workspace's media folder. */
export async function startUpload(fileName: string) {
  const { workspace } = await requireWorkspace();
  return createMediaUpload({ workspaceId: workspace.id, fileName });
}

/** Upload step 2: records the file in the library and returns it for the editor. */
export async function finishUpload(input: {
  path: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  durationMs?: number;
}) {
  const { workspace } = await requireWorkspace();
  const id = await registerMediaAsset({ workspaceId: workspace.id, ...input });
  return { id };
}

/** "Otevřít v editoru" (07): saves the brief and continues to the first network's variant. */
export async function saveBriefAction(input: Omit<BriefInput, "workspaceId">, next: "editor" | "stay"): Promise<Result | { id: string }> {
  const { workspace } = await requireWorkspace();
  if (!input.title.trim()) return { error: "Doplň název příspěvku." };
  if (next === "editor" && !input.variants.length) return { error: "Vyber aspoň jednu síť." };
  let id: string;
  try {
    id = await saveBrief({ ...input, title: input.title.trim(), workspaceId: workspace.id });
  } catch (e) {
    return failure(e, "Příspěvek se nepodařilo uložit. Zkus to prosím znovu.");
  }
  if (next === "stay") return { id };
  const post = await getEditorPost(id);
  const first = post?.variants[0];
  redirect(first ? `/prispevky/novy/${first.network}?id=${id}&v=${first.id}` : `/prispevky/novy?id=${id}`);
}

/** "Uložit koncept" / "Vybrat termíny" (08, 09). */
export async function saveVariantAction(
  input: { postId: string; variantId: string; caption: string; format: PostFormatValue; time: string },
  next: "stay" | "terms" | { variantId: string; network: string },
): Promise<Result> {
  try {
    await saveVariant(input);
  } catch (e) {
    return failure(e, "Text se nepodařilo uložit. Zkus to prosím znovu.");
  }
  if (next === "stay") return;
  if (next === "terms") redirect(`/prispevky/novy/terminy?id=${input.postId}`);
  redirect(`/prispevky/novy/${next.network}?id=${input.postId}&v=${next.variantId}`);
}

/** "Kdy příspěvek vydat?" (O01): the date and each network's time. */
export async function saveTimesAction(input: { postId: string; date: string; times: Record<string, string> }): Promise<Result> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { error: "Vyber den vydání." };
  try {
    const post = await getEditorPost(input.postId);
    if (!post) return { error: "Příspěvek nenalezen." };
    await saveTimes({ post, date: input.date, times: input.times });
  } catch (e) {
    return failure(e, "Termíny se nepodařilo uložit. Zkus to prosím znovu.");
  }
  redirect(`/prispevky/novy/schvaleni?id=${input.postId}`);
}

/**
 * "Odeslat ke schválení" (10). In a workspace that does not require approval, or when the owner
 * or an admin plans without it, the post is scheduled right away.
 */
export async function requestApprovalAction(input: {
  postId: string;
  approverId: string | null;
  note: string;
  decideBy: string | null;
  skipApproval: boolean;
}): Promise<Result> {
  try {
    const post = await getEditorPost(input.postId);
    if (!post) return { error: "Příspěvek nenalezen." };
    if (!post.date) return { error: "Nejdřív vyber termín vydání." };
    if (!post.variants.length) return { error: "Příspěvek nemá žádnou síť." };
    if (input.skipApproval) {
      await schedulePost(input.postId);
    } else {
      if (!input.approverId) return { error: "Vyber, kdo příspěvek schválí." };
      await setApprover(input.postId, input.approverId);
      await submitForApproval(input.postId, { note: input.note, decideBy: input.decideBy });
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    if (/media|médi/i.test(message)) return failure(e, "Některé síti chybí fotka nebo video.");
    return failure(e, "Příspěvek se nepodařilo odeslat. Zkus to prosím znovu.");
  }
  redirect(`/prispevky/novy/naplanovano?id=${input.postId}`);
}
