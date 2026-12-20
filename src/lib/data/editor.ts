import "server-only";
import type { Network } from "@/lib/domain";
import type { PostFormatValue, PostStateValue } from "@/lib/supabase/database.types";
import { check, db, ok, signedUrls, type Db } from "./client";
import { setPostMedia } from "./posts";
import { zonedInstant, zonedParts } from "./time";

/** A file of the post as the editor shows it (preview URL valid for an hour). */
export type EditorMedia = {
  id: string;
  kind: "image" | "video" | "document";
  url: string;
  fileName: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  durationMs: number | null;
};

export type EditorVariant = {
  id: string;
  socialAccountId: string;
  network: Network;
  account: { name: string; handle: string | null };
  format: PostFormatValue;
  caption: string;
  /** HH:MM local: the variant's own time, or the post's. */
  time: string;
};

/** Everything the live editor edits, with the ids the writes need. */
export type EditorPost = {
  id: string;
  workspaceId: string;
  title: string;
  brief: string;
  state: PostStateValue;
  /** YYYY-MM-DD local, "" for a draft without a date. */
  date: string;
  /** HH:MM local of the post (earliest variant). */
  time: string;
  approverId: string | null;
  createdBy: string | null;
  media: EditorMedia[];
  variants: EditorVariant[];
  timeZone: string;
};

const MEDIA_FIELDS = "id, kind, storage_path, file_name, mime_type, width, height, size_bytes, duration_ms";
type MediaRow = {
  id: string; kind: EditorMedia["kind"]; storage_path: string; file_name: string; mime_type: string;
  width: number | null; height: number | null; size_bytes: number; duration_ms: number | null;
};

async function toMedia(c: Db, rows: MediaRow[]): Promise<EditorMedia[]> {
  const urls = await signedUrls(c, rows.map((r) => r.storage_path));
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    url: urls.get(r.storage_path) ?? "",
    fileName: r.file_name,
    mimeType: r.mime_type,
    width: r.width,
    height: r.height,
    sizeBytes: r.size_bytes,
    durationMs: r.duration_ms,
  }));
}

/** A post for the editor, or null when it does not exist or the user cannot see it. */
export async function getEditorPost(postId: string, client?: Db): Promise<EditorPost | null> {
  const c = await db(client);
  if (!/^[0-9a-f-]{36}$/i.test(postId)) return null;
  const row = ok(
    await c
      .from("posts")
      .select(
        `id, workspace_id, title, brief, state, scheduled_at, approver_id, created_by,
         workspaces(time_zone),
         post_variants(id, social_account_id, network, format, caption, scheduled_at, social_accounts(name, handle)),
         post_media(position, variant_id, media_assets(${MEDIA_FIELDS}))`,
      )
      .eq("id", postId)
      .maybeSingle(),
    "post",
  ) as unknown as null | {
    id: string; workspace_id: string; title: string; brief: string; state: PostStateValue; scheduled_at: string | null;
    approver_id: string | null; created_by: string | null;
    workspaces: { time_zone: string };
    post_variants: { id: string; social_account_id: string; network: Network; format: PostFormatValue; caption: string; scheduled_at: string | null; social_accounts: { name: string; handle: string | null } }[];
    post_media: { position: number; variant_id: string | null; media_assets: MediaRow }[];
  };
  if (!row) return null;
  const timeZone = row.workspaces.time_zone;
  const local = row.scheduled_at ? zonedParts(row.scheduled_at, timeZone) : { date: "", time: "" };
  const shared = row.post_media.filter((m) => m.variant_id === null).sort((a, b) => a.position - b.position);
  const order: Network[] = ["instagram", "facebook", "linkedin", "tiktok"];
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    title: row.title,
    brief: row.brief,
    state: row.state,
    date: local.date,
    time: local.time,
    approverId: row.approver_id,
    createdBy: row.created_by,
    media: await toMedia(c, shared.map((m) => m.media_assets)),
    variants: [...row.post_variants]
      .sort((a, b) => order.indexOf(a.network) - order.indexOf(b.network) || a.social_accounts.name.localeCompare(b.social_accounts.name))
      .map((v) => ({
        id: v.id,
        socialAccountId: v.social_account_id,
        network: v.network,
        account: v.social_accounts,
        format: v.format,
        caption: v.caption,
        time: v.scheduled_at ? zonedParts(v.scheduled_at, timeZone).time : local.time,
      })),
    timeZone,
  };
}

export type BriefInput = {
  workspaceId: string;
  id?: string;
  title: string;
  brief: string;
  /** YYYY-MM-DD local, "" = no date yet */
  date: string;
  mediaAssetIds: string[];
  /** Profiles the post goes to, with their time (HH:MM) and format. */
  variants: { socialAccountId: string; time: string; format: PostFormatValue }[];
};

/**
 * Saves "Nový příspěvek" (07): creates the post or updates it, adds and removes network variants
 * (captions of the ones kept stay), sets the post's time to the earliest variant's.
 */
export async function saveBrief(input: BriefInput, client?: Db): Promise<string> {
  const c = await db(client);
  const ws = check(await c.from("workspaces").select("time_zone").eq("id", input.workspaceId).single(), "workspace");
  const times = input.variants.map((v) => v.time).filter(Boolean).sort();
  const postTime = times[0] ?? "09:00";
  const at = (time: string) => (input.date ? zonedInstant(input.date, time || postTime, ws.time_zone).toISOString() : null);
  const fields = { title: input.title, brief: input.brief, scheduled_at: at(postTime) };

  let postId = input.id;
  if (postId) {
    ok(await c.from("posts").update(fields).eq("id", postId), "update post");
  } else {
    const { data: user } = await c.auth.getUser();
    if (!user.user) throw new Error("Nepřihlášený uživatel.");
    postId = check(
      await c.from("posts").insert({ ...fields, workspace_id: input.workspaceId, created_by: user.user.id }).select("id").single(),
      "create post",
    ).id;
  }

  const existing = check(await c.from("post_variants").select("id, social_account_id").eq("post_id", postId), "variants") as {
    id: string;
    social_account_id: string;
  }[];
  const keep = new Set(input.variants.map((v) => v.socialAccountId));
  const gone = existing.filter((v) => !keep.has(v.social_account_id)).map((v) => v.id);
  if (gone.length) ok(await c.from("post_variants").delete().in("id", gone), "remove variants");

  for (const v of input.variants) {
    const own = v.time && v.time !== postTime ? at(v.time) : null;
    const found = existing.find((e) => e.social_account_id === v.socialAccountId);
    if (found) {
      ok(await c.from("post_variants").update({ format: v.format, scheduled_at: own }).eq("id", found.id), "update variant");
    } else {
      ok(
        await c.from("post_variants").insert({ post_id: postId, social_account_id: v.socialAccountId, format: v.format, scheduled_at: own, caption: "" } as never),
        "add variant",
      );
    }
  }
  await setPostMedia(postId, input.mediaAssetIds, null, c);
  return postId;
}

/** Saves one variant's text, format and time (08, 09). */
export async function saveVariant(
  input: { postId: string; variantId: string; caption: string; format: PostFormatValue; time: string },
  client?: Db,
) {
  const c = await db(client);
  const post = await getEditorPost(input.postId, c);
  if (!post) throw new Error("Příspěvek nenalezen.");
  await saveTimes({ post, times: { [input.variantId]: input.time } }, c);
  ok(await c.from("post_variants").update({ caption: input.caption, format: input.format }).eq("id", input.variantId), "save variant");
}

/**
 * Sets the date and the time of each variant (O01, 41, 42): the post keeps the earliest time and
 * variants that go out later get their own.
 */
export async function saveTimes(
  input: { post: EditorPost; date?: string; times: Record<string, string> },
  client?: Db,
) {
  const c = await db(client);
  const { post } = input;
  const date = input.date ?? post.date;
  if (!date) return;
  const merged = post.variants.map((v) => ({ id: v.id, time: input.times[v.id] || v.time || "09:00" }));
  const postTime = merged.map((v) => v.time).sort()[0] ?? "09:00";
  ok(await c.from("posts").update({ scheduled_at: zonedInstant(date, postTime, post.timeZone).toISOString() }).eq("id", post.id), "post time");
  for (const v of merged) {
    const own = v.time !== postTime ? zonedInstant(date, v.time, post.timeZone).toISOString() : null;
    ok(await c.from("post_variants").update({ scheduled_at: own }).eq("id", v.id), "variant time");
  }
}

/** People who can approve in a workspace (owners, admins, approvers), for "Kdo schválí". */
export async function listApprovers(workspaceId: string, client?: Db): Promise<{ id: string; name: string }[]> {
  const c = await db(client);
  const members = check(
    await c.from("workspace_members").select("user_id, role").eq("workspace_id", workspaceId).is("suspended_at", null).in("role", ["owner", "admin", "approver"]),
    "approvers",
  ) as { user_id: string; role: string }[];
  if (!members.length) return [];
  const profiles = check(await c.from("profiles").select("id, full_name").in("id", members.map((m) => m.user_id)), "profiles") as {
    id: string;
    full_name: string;
  }[];
  return members.map((m) => ({ id: m.user_id, name: profiles.find((p) => p.id === m.user_id)?.full_name?.trim() || "Člen týmu" }));
}

export async function setApprover(postId: string, approverId: string | null, client?: Db) {
  const c = await db(client);
  ok(await c.from("posts").update({ approver_id: approverId }).eq("id", postId), "approver");
}

/** Drafts of a workspace without a date or not sent yet ("Koncepty"), newest first. */
export async function listDrafts(workspaceId: string, client?: Db) {
  const c = await db(client);
  const rows = check(
    await c
      .from("posts")
      .select(`id, title, state, updated_at, post_variants(network, format), post_media(position, variant_id, media_assets(kind, storage_path))`)
      .eq("workspace_id", workspaceId)
      .in("state", ["draft", "changes_requested"])
      .order("updated_at", { ascending: false }),
    "drafts",
  ) as unknown as {
    id: string; title: string; state: PostStateValue; updated_at: string;
    post_variants: { network: Network; format: PostFormatValue }[];
    post_media: { position: number; variant_id: string | null; media_assets: { kind: string; storage_path: string } | null }[];
  }[];
  const cover = (r: (typeof rows)[number]) =>
    [...r.post_media].filter((m) => m.media_assets?.kind === "image").sort((a, b) => a.position - b.position)[0]?.media_assets?.storage_path ?? "";
  const urls = await signedUrls(c, rows.map(cover));
  return rows.map((r) => ({ ...r, cover: urls.get(cover(r)) ?? "" }));
}

/** Deletes a draft (only drafts; RLS limits it to editors). */
export async function deleteDraft(postId: string, client?: Db) {
  const c = await db(client);
  ok(await c.from("posts").delete().eq("id", postId).in("state", ["draft", "changes_requested"]), "delete draft");
}
