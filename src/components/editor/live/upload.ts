"use client";

import { finishUpload, startUpload } from "@/app/(app)/prispevky/actions";
import { createClient } from "@/lib/supabase/client";

export type UploadedMedia = {
  id: string;
  kind: "image" | "video";
  url: string;
  fileName: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  durationMs: number | null;
};

/** Size (and length of a video) read in the browser before the upload. */
function measure(file: File, url: string): Promise<{ width?: number; height?: number; durationMs?: number }> {
  return new Promise((resolve) => {
    if (file.type.startsWith("image/")) {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve({});
      img.src = url;
    } else if (file.type.startsWith("video/")) {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () =>
        resolve({ width: video.videoWidth, height: video.videoHeight, durationMs: Math.round(video.duration * 1000) });
      video.onerror = () => resolve({});
      video.src = url;
    } else resolve({});
  });
}

/** Uploads a photo or video into the workspace's media and returns it with a local preview URL. */
export async function uploadMedia(file: File): Promise<UploadedMedia> {
  if (!/^(image|video)\//.test(file.type)) throw new Error("Nahraj fotku nebo video.");
  const preview = URL.createObjectURL(file);
  const size = await measure(file, preview);
  const target = await startUpload(file.name);
  const { error } = await createClient().storage.from("media").uploadToSignedUrl(target.path, target.token, file, { contentType: file.type });
  if (error) throw new Error("Soubor se nepodařilo nahrát.");
  const { id } = await finishUpload({ path: target.path, fileName: file.name, mimeType: file.type, sizeBytes: file.size, ...size });
  return {
    id,
    kind: file.type.startsWith("video/") ? "video" : "image",
    url: preview,
    fileName: file.name,
    mimeType: file.type,
    width: size.width ?? null,
    height: size.height ?? null,
    sizeBytes: file.size,
    durationMs: size.durationMs ?? null,
  };
}
