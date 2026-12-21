import "server-only";
import { randomUUID } from "node:crypto";
import type { MediaKind } from "@/lib/supabase/database.types";
import { check, db, MEDIA_BUCKET, signedUrls, type Db } from "./client";

const KIND_BY_MIME: [RegExp, MediaKind][] = [
  [/^image\//, "image"],
  [/^video\//, "video"],
  [/^application\/pdf$/, "document"],
];

/**
 * Step 1 of an upload: a signed upload URL into the workspace's folder. The browser uploads the
 * file there (supabase.storage.from("media").uploadToSignedUrl), then calls registerMediaAsset.
 */
export async function createMediaUpload(params: { workspaceId: string; fileName: string }, client?: Db) {
  const c = await db(client);
  const ext = params.fileName.includes(".") ? params.fileName.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  const path = `${params.workspaceId}/${randomUUID()}${ext ? `.${ext}` : ""}`;
  const res = check(await c.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path), "upload URL");
  return { path, token: res.token, signedUrl: res.signedUrl };
}

/** Step 2: records the uploaded file in the library. */
export async function registerMediaAsset(
  input: {
    workspaceId: string;
    path: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    width?: number;
    height?: number;
    durationMs?: number;
    altText?: string;
  },
  client?: Db,
): Promise<string> {
  const c = await db(client);
  const kind = KIND_BY_MIME.find(([re]) => re.test(input.mimeType))?.[1];
  if (!kind) throw new Error(`Nepodporovaný typ souboru: ${input.mimeType}`);
  const { data: user } = await c.auth.getUser();
  const row = check(
    await c
      .from("media_assets")
      .insert({
        workspace_id: input.workspaceId,
        storage_path: input.path,
        kind,
        mime_type: input.mimeType,
        file_name: input.fileName,
        size_bytes: input.sizeBytes,
        width: input.width ?? null,
        height: input.height ?? null,
        duration_ms: input.durationMs ?? null,
        alt_text: input.altText ?? "",
        created_by: user.user?.id ?? null,
      })
      .select("id")
      .single(),
    "register media",
  );
  return row.id;
}

/** The media library, newest first, with preview URLs. */
export async function listMediaAssets(params: { workspaceId: string; kind?: MediaKind; limit?: number }, client?: Db) {
  const c = await db(client);
  let q = c.from("media_assets").select("*").eq("workspace_id", params.workspaceId).order("created_at", { ascending: false }).limit(params.limit ?? 100);
  if (params.kind) q = q.eq("kind", params.kind);
  const rows = check(await q, "media");
  const urls = await signedUrls(c, rows.map((r) => r.storage_path));
  return rows.map((r) => ({ ...r, url: urls.get(r.storage_path) ?? "" }));
}
