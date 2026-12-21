import "server-only";
import type { LibraryItem, Network, PostMedia, PostState } from "@/lib/domain";
import { NETWORK_LABEL, POST_FORMAT_LABEL } from "@/lib/domain";
import { check, db, signedUrls, type Db } from "./client";
import { planFormat } from "./map";
import { zonedParts } from "./time";

/**
 * "Knihovna obsahu" (06) and "Uložené koncepty" (25): the workspace's posts, newest first, and
 * the media uploaded to it ("Podklady"). Same LibraryItem shape as the prototype's cards.
 */

type PostJoin = {
  id: string;
  title: string;
  state: PostState;
  scheduled_at: string | null;
  published_at: string | null;
  updated_at: string;
  campaigns: { name: string } | null;
  post_variants: { id: string; network: Network; format: string }[];
  post_media: { position: number; variant_id: string | null; media_assets: { kind: string; storage_path: string } | null }[];
};

/** "VÝCHOD / NAD LEDOVCEM" tile for a post without a picture. */
function tile(title: string): PostMedia {
  const words = (title || "Bez názvu").toUpperCase().split(/\s+/);
  const half = Math.ceil(words.length / 2);
  return { kind: "tile", lines: [words.slice(0, half).join(" ").slice(0, 12), words.slice(half).join(" ").slice(0, 12)], icon: "mountain" };
}

/** "Instagram  /  Reel", "Instagram, LinkedIn  /  Zimní výpravy", "Bez sítě  /  Koncept". */
function meta(row: PostJoin): [string, string] {
  const networks = [...new Set(row.post_variants.map((v) => v.network))];
  const first = networks.length === 0 ? "Bez sítě" : networks.length === 1 ? NETWORK_LABEL[networks[0]] : networks.map((n) => NETWORK_LABEL[n]).join(", ");
  if (row.campaigns?.name && networks.length !== 1) return [first, row.campaigns.name];
  const formats = [...new Set(row.post_variants.map((v) => POST_FORMAT_LABEL[planFormat(v.format as never)]))];
  return [first, formats.join(" a ") || row.campaigns?.name || "Koncept"];
}

/** Where a card opens: the editor for drafts, the plan detail of the first variant otherwise. */
function href(row: PostJoin) {
  if (row.state === "draft" || row.state === "changes_requested" || !row.post_variants.length) return `/prispevky/novy?id=${row.id}`;
  return `/prispevky/${row.post_variants[0].id}`;
}

export async function listLibraryItems(params: { workspaceId: string; drafts?: boolean; limit?: number }, client?: Db): Promise<LibraryItem[]> {
  const c = await db(client);
  let q = c
    .from("posts")
    .select(
      "id, title, state, scheduled_at, published_at, updated_at, campaigns(name), post_variants(id, network, format), post_media(position, variant_id, media_assets(kind, storage_path))",
    )
    .eq("workspace_id", params.workspaceId)
    .order("updated_at", { ascending: false })
    .limit(params.limit ?? 120);
  if (params.drafts) q = q.in("state", ["draft", "changes_requested"]);
  const rows = check(await q, "library") as unknown as PostJoin[];

  const cover = (r: PostJoin) =>
    [...r.post_media]
      .filter((m) => m.media_assets?.kind === "image")
      .sort((a, b) => Number(a.variant_id !== null) - Number(b.variant_id !== null) || a.position - b.position)[0]?.media_assets?.storage_path ?? "";
  const urls = await signedUrls(c, rows.map(cover));

  return rows.map((r) => {
    const src = urls.get(cover(r));
    return {
      id: r.id,
      title: r.title || "Bez názvu",
      meta: meta(r),
      state: r.state,
      media: src ? { kind: "photo", src } : tile(r.title),
      href: href(r),
    };
  });
}

/** An uploaded file in "Podklady". */
export type LibraryAsset = {
  id: string;
  fileName: string;
  kind: "image" | "video" | "document";
  url: string;
  /** "Fotka  /  20. 12." */
  meta: [string, string];
};

const KIND_LABEL = { image: "Fotka", video: "Video", document: "Dokument" } as const;

export async function listLibraryAssets(params: { workspaceId: string; timeZone: string; limit?: number }, client?: Db): Promise<LibraryAsset[]> {
  const c = await db(client);
  const rows = check(
    await c
      .from("media_assets")
      .select("id, kind, file_name, storage_path, created_at")
      .eq("workspace_id", params.workspaceId)
      .order("created_at", { ascending: false })
      .limit(params.limit ?? 60),
    "media",
  );
  const urls = await signedUrls(c, rows.map((r) => r.storage_path));
  return rows.map((r) => {
    const { date } = zonedParts(r.created_at, params.timeZone);
    const [, m, d] = date.split("-").map(Number);
    return {
      id: r.id,
      fileName: r.file_name || "Soubor",
      kind: r.kind,
      url: urls.get(r.storage_path) ?? "",
      meta: [KIND_LABEL[r.kind], `Nahráno ${d}. ${m}.`],
    };
  });
}
