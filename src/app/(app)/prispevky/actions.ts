"use server";

import Anthropic from "@anthropic-ai/sdk";
import { redirect } from "next/navigation";
import { aiTextsEnabled, suggestCaptions } from "@/lib/ai/captions";
import {
  canEditContent,
  chooseTextOption,
  createMediaUpload,
  getBrandStyle,
  getEditorPost,
  registerMediaAsset,
  saveBrief,
  saveTextOptions,
  saveTimes,
  saveVariant,
  schedulePost,
  setApprover,
  submitForApproval,
  type BriefInput,
} from "@/lib/data";
import type { TextOption } from "@/lib/domain";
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
  next: "stay" | "terms" | "text" | { variantId: string; network: string },
): Promise<Result> {
  try {
    await saveVariant(input);
  } catch (e) {
    return failure(e, "Text se nepodařilo uložit. Zkus to prosím znovu.");
  }
  if (next === "stay") return;
  if (next === "terms") redirect(`/prispevky/novy/terminy?id=${input.postId}`);
  if (next === "text") {
    const post = await getEditorPost(input.postId);
    const network = post?.variants.find((v) => v.id === input.variantId)?.network ?? "instagram";
    redirect(`/prispevky/novy/${network}/text?id=${input.postId}&v=${input.variantId}`);
  }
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

/**
 * "Navrhnout texty" (18): Claude writes three captions for a variant from the brief, the photo and
 * the brand's style. They are stored on the variant so the page shows them again later.
 */
export async function suggestTextsAction(input: { postId: string; variantId: string }): Promise<{ error: string } | { options: TextOption[] }> {
  if (!aiTextsEnabled()) return { error: "Návrhy textů zatím nejsou zapnuté." };
  const { workspace } = await requireWorkspace();
  if (!canEditContent(workspace.role)) return { error: "Texty příspěvků upravují autoři a správci." };
  try {
    const post = await getEditorPost(input.postId);
    const variant = post?.variants.find((v) => v.id === input.variantId);
    if (!post || !variant || post.workspaceId !== workspace.id) return { error: "Příspěvek nenalezen." };
    const style = await getBrandStyle(workspace.id);
    const photo = post.media.find((m) => m.kind === "image" && m.url);
    const options = await suggestCaptions({
      brand: workspace.name,
      style,
      network: variant.network,
      format: variant.format,
      title: post.title,
      brief: post.brief,
      current: variant.caption,
      others: post.variants.filter((v) => v.id !== variant.id).map((v) => ({ network: v.network, caption: v.caption })),
      image: photo ? { url: photo.url, mimeType: photo.mimeType } : undefined,
    });
    await saveTextOptions(variant.id, options);
    return { options };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      return failure(e, "Návrhy textů teď nejdou: klíč ke Claude API v nastavení serveru není platný.");
    }
    if (e instanceof Anthropic.RateLimitError) return failure(e, "Návrhů je teď moc najednou. Zkus to prosím za minutu.");
    return failure(e, "Návrhy se nepodařilo připravit. Zkus to prosím za chvíli znovu.");
  }
}

/** "Použít …" (18): the chosen caption becomes the variant's text; back to the variant. */
export async function chooseTextAction(input: { postId: string; variantId: string; optionId: string | null; text: string }): Promise<Result> {
  let network: string;
  try {
    const post = await getEditorPost(input.postId);
    const variant = post?.variants.find((v) => v.id === input.variantId);
    if (!post || !variant) return { error: "Příspěvek nenalezen." };
    const option = input.optionId ? variant.textOptions.find((o) => o.id === input.optionId) : null;
    await chooseTextOption(variant.id, { id: option?.id ?? null, text: option?.text ?? input.text });
    network = variant.network;
  } catch (e) {
    return failure(e, "Text se nepodařilo uložit. Zkus to prosím znovu.");
  }
  redirect(`/prispevky/novy/${network}?id=${input.postId}&v=${input.variantId}`);
}

/** "Použít 19:00" (O03, O04): the advised time for one network with the other times picked so far, then back to the times. */
export async function applyAdvisedTimeAction(input: { postId: string; date: string; times: Record<string, string> }): Promise<Result> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Object.values(input.times).some((t) => !/^\d{2}:\d{2}$/.test(t))) return { error: "Neplatný termín." };
  try {
    const post = await getEditorPost(input.postId);
    if (!post) return { error: "Příspěvek nenalezen." };
    await saveTimes({ post, date: input.date, times: input.times });
  } catch (e) {
    return failure(e, "Čas se nepodařilo uložit. Zkus to prosím znovu.");
  }
  redirect(`/prispevky/novy/terminy?id=${input.postId}`);
}
