import "server-only";
import type { Network, PostState } from "@/lib/domain";
import type { ApprovalDecision, PostFormatValue, PostRow } from "@/lib/supabase/database.types";
import { check, db, ok, signedUrls, type Db } from "./client";
import { toMonthThemes, toPlannedPosts, toPostDraft, type PlanPublication } from "./map";
import { utcRangeForLocalDays, zonedInstant, zonedParts } from "./time";
import type { MonthTheme, PlannedPost, PostDetail, PostDraft, TextOption } from "./types";

async function workspaceTimeZone(client: Db, workspaceId: string) {
  const ws = check(await client.from("workspaces").select("time_zone").eq("id", workspaceId).single(), "workspace");
  return ws.time_zone;
}

/**
 * Plan cards for local days from..to (YYYY-MM-DD, inclusive) in the workspace's time zone: one per
 * network variant, the same shape as the plan's mock data. Optional filter by network.
 */
export async function listPlannedPosts(
  params: { workspaceId: string; from: string; to: string; network?: Network },
  client?: Db,
): Promise<PlannedPost[]> {
  const c = await db(client);
  const timeZone = await workspaceTimeZone(c, params.workspaceId);
  const { gte, lt } = utcRangeForLocalDays(params.from, params.to);

  let q = c
    .from("posts")
    .select("id, title, state, scheduled_at, published_at, post_variants!inner(id, network, format, scheduled_at), publications(variant_id, status, published_at), post_media(position, variant_id, media_assets(storage_path, kind))")
    .eq("workspace_id", params.workspaceId)
    .or(`and(scheduled_at.gte.${gte},scheduled_at.lt.${lt}),and(published_at.gte.${gte},published_at.lt.${lt})`);
  if (params.network) q = q.eq("post_variants.network", params.network);
  const rows = check(await q, "posts") as unknown as (Pick<PostRow, "id" | "title" | "state" | "scheduled_at" | "published_at"> & {
    post_variants: { id: string; network: Network; format: PostFormatValue; scheduled_at: string | null }[];
    publications: PlanPublication[];
    post_media: { position: number; variant_id: string | null; media_assets: { storage_path: string; kind: string } | null }[];
  })[];

  const thumbPath = (r: (typeof rows)[number]) =>
    [...r.post_media]
      .filter((m) => m.media_assets?.kind === "image")
      .sort((a, b) => Number(a.variant_id !== null) - Number(b.variant_id !== null) || a.position - b.position)[0]?.media_assets
      ?.storage_path ?? "";
  const urls = await signedUrls(c, rows.map(thumbPath));
  return toPlannedPosts(
    rows.map((r) => ({ ...r, thumbnail: urls.get(thumbPath(r)) ?? null })),
    timeZone,
    { from: params.from, to: params.to },
  );
}

/** Month themes (campaign and its cover) for the quarterly view. */
export async function listMonthThemes(params: { workspaceId: string; year: number }, client?: Db): Promise<MonthTheme[]> {
  const c = await db(client);
  const rows = check(
    await c
      .from("campaigns")
      .select("name, starts_on, ends_on, media_assets(storage_path)")
      .eq("workspace_id", params.workspaceId)
      .or(`starts_on.is.null,starts_on.lte.${params.year}-12-31`)
      .or(`ends_on.is.null,ends_on.gte.${params.year}-01-01`)
      .order("starts_on", { ascending: true, nullsFirst: true }),
    "campaigns",
  ) as unknown as { name: string; starts_on: string | null; ends_on: string | null; media_assets: { storage_path: string } | null }[];
  const urls = await signedUrls(c, rows.map((r) => r.media_assets?.storage_path ?? ""));
  return toMonthThemes(
    rows.map((r) => ({ ...r, cover: r.media_assets ? (urls.get(r.media_assets.storage_path) ?? null) : null })),
    params.year,
  );
}

/** Everything the editor and the approval screens show about one post. */
export async function getPostDetail(postId: string, client?: Db): Promise<PostDetail | null> {
  const c = await db(client);
  const res = await c
    .from("posts")
    .select(
      `id, workspace_id, title, state, scheduled_at, published_at,
       campaigns(id, name),
       post_variants(id, network, social_account_id, format, caption, first_comment, link_url, settings),
       post_media(id, variant_id, position, media_assets(kind, storage_path, alt_text)),
       post_approvals(requested_at, requested_by, decided_at, decided_by, decision, comment),
       post_comments(id, author_id, body, created_at),
       publications(variant_id, status, permalink, published_at, last_error, created_at)`,
    )
    .eq("id", postId)
    .maybeSingle();
  const row = ok(res, "post") as unknown as null | {
    id: string; workspace_id: string; title: string; state: PostState; scheduled_at: string | null; published_at: string | null;
    campaigns: { id: string; name: string } | null;
    post_variants: { id: string; network: Network; social_account_id: string; format: PostFormatValue; caption: string; first_comment: string | null; link_url: string | null; settings: Record<string, unknown> }[];
    post_media: { id: string; variant_id: string | null; position: number; media_assets: { kind: string; storage_path: string; alt_text: string } }[];
    post_approvals: { requested_at: string; requested_by: string | null; decided_at: string | null; decided_by: string | null; decision: string | null; comment: string | null }[];
    post_comments: { id: string; author_id: string | null; body: string; created_at: string }[];
    publications: { variant_id: string; status: PostDetail["variants"][number]["publication"] extends infer P ? P extends { status: infer S } ? S : never : never; permalink: string | null; published_at: string | null; last_error: string | null; created_at: string }[];
  };
  if (!row) return null;
  const urls = await signedUrls(c, row.post_media.map((m) => m.media_assets.storage_path));
  const latestPublication = (variantId: string) =>
    row.publications.filter((p) => p.variant_id === variantId).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    title: row.title,
    state: row.state,
    scheduledAt: row.scheduled_at,
    publishedAt: row.published_at,
    campaign: row.campaigns,
    variants: row.post_variants.map((v) => {
      const p = latestPublication(v.id);
      return {
        id: v.id,
        network: v.network,
        socialAccountId: v.social_account_id,
        format: v.format,
        caption: v.caption,
        firstComment: v.first_comment,
        linkUrl: v.link_url,
        settings: v.settings ?? {},
        publication: p ? { status: p.status, permalink: p.permalink, publishedAt: p.published_at, lastError: p.last_error } : null,
      };
    }),
    media: row.post_media
      .sort((a, b) => a.position - b.position)
      .map((m) => ({
        id: m.id,
        variantId: m.variant_id,
        kind: m.media_assets.kind,
        url: urls.get(m.media_assets.storage_path) ?? "",
        altText: m.media_assets.alt_text,
        position: m.position,
      })),
    approvals: row.post_approvals
      .sort((a, b) => b.requested_at.localeCompare(a.requested_at))
      .map((a) => ({ requestedAt: a.requested_at, requestedBy: a.requested_by, decidedAt: a.decided_at, decidedBy: a.decided_by, decision: a.decision, comment: a.comment })),
    comments: row.post_comments
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((x) => ({ id: x.id, authorId: x.author_id, body: x.body, createdAt: x.created_at })),
  };
}

// --- Editor -------------------------------------------------------------------------------------

type MediaJoin = { position: number; variant_id: string | null; media_assets: { kind: string; storage_path: string; file_name: string; mime_type: string; width: number | null; height: number | null; size_bytes: number; duration_ms: number | null } };

/** The editor's PostDraft (same shape as the editor's mock data). */
export async function getPostDraft(postId: string, client?: Db): Promise<PostDraft | null> {
  const c = await db(client);
  const res = await c
    .from("posts")
    .select(
      `id, title, brief, scheduled_at, created_by, approver_id,
       workspaces(name, time_zone),
       campaigns(name),
       post_variants(id, network, format, ratio, scheduled_at, caption, text_options, social_accounts(name, handle)),
       post_media(position, variant_id, media_assets(kind, storage_path, file_name, mime_type, width, height, size_bytes, duration_ms))`,
    )
    .eq("id", postId)
    .maybeSingle();
  const row = ok(res, "post") as unknown as null | {
    id: string; title: string; brief: string; scheduled_at: string | null; created_by: string | null; approver_id: string | null;
    workspaces: { name: string; time_zone: string };
    campaigns: { name: string } | null;
    post_variants: { id: string; network: Network; format: PostFormatValue; ratio: string | null; scheduled_at: string | null; caption: string; text_options: unknown; social_accounts: { name: string; handle: string | null } }[];
    post_media: MediaJoin[];
  };
  if (!row) return null;

  const people = [row.created_by, row.approver_id].filter((x): x is string => Boolean(x));
  const profiles = people.length
    ? check(await c.from("profiles").select("id, full_name, full_name_genitive").in("id", people), "profiles")
    : [];
  const person = (id: string | null) => profiles.find((p) => p.id === id) ?? null;
  const urls = await signedUrls(c, row.post_media.map((m) => m.media_assets.storage_path));
  const media = (variantId: string | null) =>
    row.post_media
      .filter((m) => m.variant_id === variantId)
      .sort((a, b) => a.position - b.position)
      .map((m) => ({ ...m.media_assets, url: urls.get(m.media_assets.storage_path) ?? "" }));

  return toPostDraft({
    post: row,
    timeZone: row.workspaces.time_zone,
    brand: row.workspaces.name,
    campaign: row.campaigns?.name ?? null,
    author: person(row.created_by),
    approver: person(row.approver_id),
    sharedMedia: media(null),
    variants: [...row.post_variants]
      .sort((a, b) => a.network.localeCompare(b.network))
      .map((v) => ({ ...v, media: media(v.id), account: v.social_accounts })),
  });
}

export type DraftVariantInput = {
  socialAccountId: string;
  format: PostFormatValue;
  /** HH:MM local; empty = the post's time */
  time?: string;
  text: string;
  ratio?: string | null;
  textOptions?: TextOption[];
  selectedTextOption?: string | null;
  firstComment?: string | null;
  linkUrl?: string | null;
  settings?: Record<string, unknown>;
  /** Title card of a story ("Pohled od jezera", "Kde tě zastihla první zima?"); stored in settings.story. */
  story?: { title: string; question: string } | null;
  /** Media only for this network; leave out to use the post's shared media. */
  mediaAssetIds?: string[];
};

/**
 * Saves the editor in one go: creates the post (no id) or updates it, its variants (profiles left
 * out are removed) and media. The post's time is its earliest variant time on `date`.
 */
export async function savePostDraft(
  input: {
    workspaceId: string;
    id?: string;
    title: string;
    brief?: string;
    campaignId?: string | null;
    approverId?: string | null;
    /** YYYY-MM-DD local; leave out for a draft without a date */
    date?: string | null;
    mediaAssetIds?: string[];
    variants: DraftVariantInput[];
  },
  client?: Db,
): Promise<string> {
  const c = await db(client);
  const timeZone = await workspaceTimeZone(c, input.workspaceId);
  const times = input.variants.map((v) => v.time).filter((t): t is string => Boolean(t)).sort();
  const postTime = times[0] ?? "09:00";
  const at = (time?: string) => (input.date ? zonedInstant(input.date, time || postTime, timeZone).toISOString() : null);
  const fields = {
    title: input.title,
    brief: input.brief ?? "",
    campaign_id: input.campaignId ?? null,
    approver_id: input.approverId ?? null,
    scheduled_at: at(postTime),
  };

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

  const keep = input.variants.map((v) => v.socialAccountId);
  let stale = c.from("post_variants").delete().eq("post_id", postId);
  if (keep.length) stale = stale.not("social_account_id", "in", `(${keep.join(",")})`);
  ok(await stale, "remove variants");

  const saved = check(
    await c
      .from("post_variants")
      .upsert(
        input.variants.map((v) => ({
          post_id: postId!,
          social_account_id: v.socialAccountId,
          format: v.format,
          caption: v.text,
          ratio: v.ratio ?? null,
          scheduled_at: v.time && v.time !== postTime ? at(v.time) : null,
          text_options: (v.textOptions ?? []) as never,
          selected_text_option: v.selectedTextOption ?? null,
          first_comment: v.firstComment ?? null,
          link_url: v.linkUrl ?? null,
          settings: { ...(v.settings ?? {}), ...(v.story ? { story: v.story } : {}) } as never,
        })),
        { onConflict: "post_id,social_account_id" },
      )
      .select("id, social_account_id"),
    "save variants",
  );

  if (input.mediaAssetIds) await setPostMedia(postId, input.mediaAssetIds, null, c);
  for (const v of input.variants) {
    if (!v.mediaAssetIds) continue;
    const variantId = saved.find((x) => x.social_account_id === v.socialAccountId)?.id;
    if (variantId) await setPostMedia(postId, v.mediaAssetIds, variantId, c);
  }
  return postId;
}

// --- Writes ------------------------------------------------------------------------------------

export type VariantInput = {
  socialAccountId: string;
  format?: PostFormatValue;
  caption?: string;
  firstComment?: string | null;
  linkUrl?: string | null;
  settings?: Record<string, unknown>;
};

/** Creates a draft. `date`/`time` are local to the workspace (the editor's date picker). */
export async function createPost(
  input: { workspaceId: string; title: string; campaignId?: string | null; date?: string; time?: string; variants?: VariantInput[] },
  client?: Db,
): Promise<string> {
  const c = await db(client);
  const { data: user } = await c.auth.getUser();
  if (!user.user) throw new Error("Nepřihlášený uživatel.");
  const timeZone = await workspaceTimeZone(c, input.workspaceId);
  const scheduledAt = input.date ? zonedInstant(input.date, input.time ?? "09:00", timeZone).toISOString() : null;
  const post = check(
    await c
      .from("posts")
      .insert({ workspace_id: input.workspaceId, title: input.title, campaign_id: input.campaignId ?? null, scheduled_at: scheduledAt, created_by: user.user.id })
      .select("id")
      .single(),
    "create post",
  );
  if (input.variants?.length) await upsertVariants(post.id, input.variants, c);
  return post.id;
}

export async function updatePost(
  postId: string,
  patch: { title?: string; campaignId?: string | null; date?: string; time?: string },
  client?: Db,
) {
  const c = await db(client);
  const update: { title?: string; campaign_id?: string | null; scheduled_at?: string } = {};
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.campaignId !== undefined) update.campaign_id = patch.campaignId;
  if (patch.date) {
    const post = check(await c.from("posts").select("workspace_id").eq("id", postId).single(), "post");
    const timeZone = await workspaceTimeZone(c, post.workspace_id);
    update.scheduled_at = zonedInstant(patch.date, patch.time ?? "09:00", timeZone).toISOString();
    // variants with their own time keep their local time on the new date
    const variants = check(await c.from("post_variants").select("id, scheduled_at").eq("post_id", postId).not("scheduled_at", "is", null), "variants");
    for (const v of variants) {
      const time = zonedParts(v.scheduled_at!, timeZone).time;
      ok(await c.from("post_variants").update({ scheduled_at: zonedInstant(patch.date, time, timeZone).toISOString() }).eq("id", v.id), "move variant");
    }
  }
  ok(await c.from("posts").update(update).eq("id", postId), "update post");
}

export async function upsertVariants(postId: string, variants: VariantInput[], client?: Db) {
  const c = await db(client);
  ok(
    await c.from("post_variants").upsert(
      variants.map((v) => ({
        post_id: postId,
        social_account_id: v.socialAccountId,
        format: v.format ?? "photo",
        caption: v.caption ?? "",
        first_comment: v.firstComment ?? null,
        link_url: v.linkUrl ?? null,
        settings: (v.settings ?? {}) as never,
      })),
      { onConflict: "post_id,social_account_id" },
    ),
    "save variants",
  );
}

export async function removeVariant(variantId: string, client?: Db) {
  const c = await db(client);
  ok(await c.from("post_variants").delete().eq("id", variantId), "remove variant");
}

/** Media of a post in order; variantId null = shared by all variants. Replaces the previous list. */
export async function setPostMedia(postId: string, mediaAssetIds: string[], variantId: string | null = null, client?: Db) {
  const c = await db(client);
  let del = c.from("post_media").delete().eq("post_id", postId);
  del = variantId ? del.eq("variant_id", variantId) : del.is("variant_id", null);
  ok(await del, "clear media");
  if (mediaAssetIds.length) {
    ok(
      await c.from("post_media").insert(mediaAssetIds.map((id, position) => ({ post_id: postId, variant_id: variantId, media_asset_id: id, position }))),
      "add media",
    );
  }
}

export async function addComment(postId: string, body: string, client?: Db) {
  const c = await db(client);
  const { data: user } = await c.auth.getUser();
  if (!user.user) throw new Error("Nepřihlášený uživatel.");
  ok(await c.from("post_comments").insert({ post_id: postId, body, author_id: user.user.id }), "comment");
}

/** Sends the post to the approver, with a note and a deadline (ISO instant) if given. */
export async function submitForApproval(postId: string, opts: { note?: string; decideBy?: string | null } = {}, client?: Db): Promise<PostRow> {
  const c = await db(client);
  const args = opts.note !== undefined || opts.decideBy
    ? { target_post: postId, note: opts.note ?? "", decide_by: opts.decideBy ?? null }
    : { target_post: postId };
  return check(await c.rpc("submit_post_for_approval", args), "submit");
}

export async function decideApproval(postId: string, decision: ApprovalDecision, comment?: string, client?: Db): Promise<PostRow> {
  return check(await (await db(client)).rpc("decide_post_approval", { target_post: postId, decision, comment: comment ?? null }), "decide");
}

export async function schedulePost(postId: string, client?: Db): Promise<PostRow> {
  return check(await (await db(client)).rpc("schedule_post", { target_post: postId }), "schedule");
}

export async function unschedulePost(postId: string, client?: Db): Promise<PostRow> {
  return check(await (await db(client)).rpc("unschedule_post", { target_post: postId }), "unschedule");
}

/** Posts waiting for approval, newest submission first (the approvals screen). */
export async function listPendingApprovals(workspaceId: string, client?: Db) {
  const c = await db(client);
  return check(
    await c
      .from("posts")
      .select("id, title, scheduled_at, post_variants(network), post_approvals(requested_at, requested_by, decided_at)")
      .eq("workspace_id", workspaceId)
      .eq("state", "pending_approval")
      .order("scheduled_at", { ascending: true }),
    "approvals",
  );
}
