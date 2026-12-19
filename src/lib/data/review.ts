import "server-only";
import type { Network } from "@/lib/domain";
import type { PostFormatValue } from "@/lib/supabase/database.types";
import { check, db, signedUrls, type Db } from "./client";
import { durationLabel, planFormat } from "./map";
import { activityText, formatName, toMember, type PersonRow } from "./people";
import { zonedParts } from "./time";
import type { DraftApproval, ReviewPost, TeamActivity } from "./types";

/** The card a story shows (settings.story of a "story" variant). */
function storyCard(settings: Record<string, unknown> | null): { title: string; question: string } | undefined {
  const story = settings?.story as { title?: unknown; question?: unknown } | undefined;
  if (!story || typeof story.title !== "string") return undefined;
  return { title: story.title, question: typeof story.question === "string" ? story.question : "" };
}

const PERSON = "id, full_name, full_name_genitive, feminine, name_forms, avatar_tone";

async function people(c: Db, workspaceId: string, ids: (string | null | undefined)[]) {
  const wanted = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  if (!wanted.length) return () => toMember(null);
  const rows = check(await c.from("profiles").select(PERSON).in("id", wanted), "profiles") as unknown as PersonRow[];
  const titles = check(
    await c.from("workspace_members").select("user_id, job_title").eq("workspace_id", workspaceId).in("user_id", wanted),
    "members",
  ) as unknown as { user_id: string; job_title: string | null }[];
  return (id: string | null | undefined) =>
    toMember(rows.find((r) => r.id === id), titles.find((t) => t.user_id === id)?.job_title);
}

async function timeZoneOf(c: Db, workspaceId: string) {
  return check(await c.from("workspaces").select("time_zone").eq("id", workspaceId).single(), "workspace").time_zone;
}

/**
 * The approvals queue ("Schvalování"): one card per network variant of posts waiting for a decision,
 * and manual variants waiting for the person to confirm they went out.
 */
export async function listReviewPosts(workspaceId: string, client?: Db): Promise<ReviewPost[]> {
  const c = await db(client);
  const timeZone = await timeZoneOf(c, workspaceId);
  type Row = {
    id: string; title: string; state: string; scheduled_at: string | null; created_by: string | null; approver_id: string | null;
    post_variants: { id: string; network: Network; format: PostFormatValue; caption: string; settings: Record<string, unknown> | null; scheduled_at: string | null; manual: boolean; owner_id: string | null; social_accounts: { name: string; handle: string | null } }[];
    post_media: { position: number; variant_id: string | null; media_assets: { kind: string; storage_path: string; duration_ms: number | null } }[];
    post_approvals: { id: string; requested_by: string | null; requested_at: string; decided_at: string | null; decided_by: string | null; decision: string | null; comment: string | null; request_note: string | null; decide_by: string | null }[];
    publications: { variant_id: string; status: string; manual: boolean; next_attempt_at: string; scheduled_at: string }[];
  };
  const rows = check(
    await c
      .from("posts")
      .select(
        `id, title, state, scheduled_at, created_by, approver_id,
         post_variants(id, network, format, caption, settings, scheduled_at, manual, owner_id, social_accounts(name, handle)),
         post_media(position, variant_id, media_assets(kind, storage_path, duration_ms)),
         post_approvals(id, requested_by, requested_at, decided_at, decided_by, decision, comment, request_note, decide_by),
         publications(variant_id, status, manual, next_attempt_at, scheduled_at)`,
      )
      .eq("workspace_id", workspaceId)
      .in("state", ["pending_approval", "awaiting_confirmation", "changes_requested"])
      .order("scheduled_at", { ascending: true }),
    "review queue",
  ) as unknown as Row[];

  const person = await people(c, workspaceId, rows.flatMap((r) => [r.created_by, r.approver_id, ...r.post_variants.map((v) => v.owner_id), ...r.post_approvals.map((a) => a.decided_by)]));
  const urls = await signedUrls(c, rows.flatMap((r) => r.post_media.map((m) => m.media_assets.storage_path)));
  const out: ReviewPost[] = [];

  for (const r of rows) {
    const round = [...r.post_approvals].sort((a, b) => b.requested_at.localeCompare(a.requested_at))[0];
    for (const v of r.post_variants) {
      const pub = r.publications.find((p) => p.variant_id === v.id && p.manual && p.status === "awaiting_confirmation");
      const waitingApproval = r.state === "pending_approval";
      if (!waitingApproval && !pub) continue;
      const when = v.scheduled_at ?? r.scheduled_at;
      const local = when ? zonedParts(when, timeZone) : { date: "", time: "" };
      const media = r.post_media
        .filter((m) => m.variant_id === v.id || m.variant_id === null)
        .sort((a, b) => Number(b.variant_id === v.id) - Number(a.variant_id === v.id) || a.position - b.position)[0];
      const owner = person(v.manual ? (v.owner_id ?? r.created_by) : r.created_by);
      const deadline = pub ? pub.scheduled_at : waitingApproval ? round?.decide_by : null;
      const format = planFormat(v.format);
      out.push({
        id: r.id,
        title: r.title,
        network: v.network,
        format,
        formatName: formatName(v.network, format),
        date: local.date,
        time: local.time,
        profile: (v.social_accounts.handle ?? v.social_accounts.name).replace(/^@/, ""),
        manual: Boolean(pub),
        owner,
        approver: person(r.approver_id),
        ...(deadline ? { decideBy: zonedParts(deadline, timeZone) } : {}),
        media: { kind: "photo", src: media ? (urls.get(media.media_assets.storage_path) ?? "") : "" },
        ...(format === "reel" || format === "video" ? { caption: v.caption, duration: durationLabel(media?.media_assets.duration_ms) } : {}),
        ...(storyCard(v.settings) ? { story: storyCard(v.settings) } : {}),
        note: { author: owner, text: round?.request_note ?? "" },
        ...(round?.decision === "changes_requested" && round.comment
          ? { returnComment: { author: person(round.decided_by), text: round.comment } }
          : {}),
      });
    }
  }
  return out;
}

/** The team's feed, newest first ("Aktivita týmu"). */
export async function listTeamActivity(workspaceId: string, limit = 20, client?: Db): Promise<TeamActivity[]> {
  const c = await db(client);
  const timeZone = await timeZoneOf(c, workspaceId);
  const rows = check(
    await c
      .from("activity_events")
      .select("kind, actor_id, data, created_at, posts(title)")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(limit),
    "activity",
  ) as unknown as { kind: string; actor_id: string | null; data: Record<string, unknown>; created_at: string; posts: { title: string } | null }[];
  const person = await people(c, workspaceId, rows.map((r) => r.actor_id));
  return rows.map((r) => {
    const who = person(r.actor_id);
    const { date, time } = zonedParts(r.created_at, timeZone);
    return { who, text: activityText(r.kind, who, r.data), post: r.posts?.title ?? "", at: `${date}T${time}` };
  });
}

/** The editor's approval panel: the latest round, the returned network and its newest text. */
export async function getDraftApproval(postId: string, client?: Db): Promise<DraftApproval | null> {
  const c = await db(client);
  const post = check(await c.from("posts").select("workspace_id, created_by, approver_id").eq("id", postId).single(), "post");
  const rounds = check(
    await c
      .from("post_approvals")
      .select("id, requested_by, request_note, decided_by, decision, comment, requested_at, post_approval_variants(variant_id, decision, comment, post_variants(network))")
      .eq("post_id", postId)
      .order("requested_at", { ascending: false })
      .limit(1),
    "approvals",
  ) as unknown as {
    id: string; requested_by: string | null; request_note: string | null; decided_by: string | null; decision: string | null; comment: string | null;
    post_approval_variants: { variant_id: string; decision: string; comment: string | null; post_variants: { network: Network } }[];
  }[];
  const round = rounds[0];
  if (!round) return null;
  const person = await people(c, post.workspace_id, [round.requested_by, round.decided_by, post.approver_id, post.created_by]);
  const returned = round.post_approval_variants.find((v) => v.decision === "changes_requested");
  let revision = { version: 0, text: "" };
  if (returned) {
    const rev = check(
      await c.from("post_variant_revisions").select("version, caption").eq("variant_id", returned.variant_id).order("version", { ascending: false }).limit(1),
      "revisions",
    );
    if (rev[0]) revision = { version: rev[0].version, text: rev[0].caption };
  }
  return {
    approver: person(round.decided_by ?? post.approver_id),
    author: person(round.requested_by ?? post.created_by),
    note: round.request_note ?? "",
    returned: { network: returned?.post_variants.network ?? "instagram", comment: returned?.comment ?? round.comment ?? "" },
    revision,
  };
}

export async function confirmManualPublication(publicationId: string, permalink?: string, client?: Db) {
  const c = await db(client);
  return check(await c.rpc("confirm_manual_publication", { target_publication: publicationId, permalink: permalink ?? null }), "confirm");
}

export async function decideByNetwork(
  postId: string,
  decisions: { variantId: string; decision: "approved" | "changes_requested"; comment?: string }[],
  client?: Db,
) {
  const c = await db(client);
  return check(
    await c.rpc("decide_post_approval_by_network", {
      target_post: postId,
      decisions: decisions.map((d) => ({ variant_id: d.variantId, decision: d.decision, comment: d.comment ?? null })),
    }),
    "decide",
  );
}
