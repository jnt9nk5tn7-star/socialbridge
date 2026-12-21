"use server";

import { createMediaUpload, registerMediaAsset } from "@/lib/data";
import { getSession } from "@/lib/session";

/** Types the "media" bucket accepts (supabase/migrations/20261219210100_media_storage.sql). */
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/quicktime", "application/pdf"];
/** Supabase Free stores files up to 50 MB. */
const MAX_BYTES = 50 * 1024 * 1024;

type Upload = { fileName: string; mimeType: string; sizeBytes: number };

function invalid(file: Upload) {
  if (!ALLOWED.includes(file.mimeType)) return `${file.fileName}: nahrát jde fotka (JPG, PNG, WebP, GIF), video (MP4, MOV) nebo PDF.`;
  if (file.sizeBytes > MAX_BYTES) return `${file.fileName}: soubor může mít nejvýš 50 MB.`;
  return null;
}

async function workspaceId() {
  const session = await getSession();
  if (!session?.workspace) throw new Error("Přihlas se prosím znovu.");
  if (session.workspace.role === "approver") throw new Error("Nahrávat podklady mohou jen členové, kteří upravují obsah.");
  return session.workspace.id;
}

/** Step 1: a signed upload URL into the workspace's folder of the "media" bucket. */
export async function startMediaUpload(file: Upload): Promise<{ path: string; token: string } | { error: string }> {
  const error = invalid(file);
  if (error) return { error };
  try {
    const { path, token } = await createMediaUpload({ workspaceId: await workspaceId(), fileName: file.fileName });
    return { path, token };
  } catch (e) {
    console.error(e);
    return { error: e instanceof Error && e.message.startsWith("Přihlas") ? e.message : "Nahrání se nepodařilo připravit. Zkus to prosím znovu." };
  }
}

/** Step 2: after the browser uploaded the file, record it in the library. */
export async function finishMediaUpload(
  input: Upload & { path: string; width?: number; height?: number },
): Promise<{ id: string } | { error: string }> {
  const error = invalid(input);
  if (error) return { error };
  try {
    const id = await workspaceId();
    if (!input.path.startsWith(`${id}/`)) return { error: "Soubor patří do jiného prostoru." };
    return { id: await registerMediaAsset({ workspaceId: id, ...input }) };
  } catch (e) {
    console.error(e);
    return { error: "Soubor se nahrál, ale nepodařilo se ho uložit do knihovny." };
  }
}
