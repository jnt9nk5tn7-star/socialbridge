"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { finishMediaUpload, startMediaUpload } from "@/app/(app)/knihovna/actions";
import { ImageIcon } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";

/** Width and height of a picture, read in the browser before the upload. */
async function imageSize(file: File) {
  if (!file.type.startsWith("image/")) return {};
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return {};
  }
}

/**
 * "Nahrát podklady": uploads pictures, videos and PDFs into the workspace's media (signed upload
 * URL from the server, the file goes straight to storage), then refreshes the library.
 */
export function UploadButton({ className }: { className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function upload(files: FileList) {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    for (const file of Array.from(files)) {
      const meta = { fileName: file.name, mimeType: file.type, sizeBytes: file.size };
      const start = await startMediaUpload(meta);
      if ("error" in start) {
        setError(start.error);
        continue;
      }
      const { error: uploadError } = await supabase.storage.from("media").uploadToSignedUrl(start.path, start.token, file, {
        contentType: file.type,
      });
      if (uploadError) {
        setError(`${file.name}: nahrání se nepovedlo. Zkus to prosím znovu.`);
        continue;
      }
      const done = await finishMediaUpload({ ...meta, path: start.path, ...(await imageSize(file)) });
      if ("error" in done) setError(done.error);
    }
    setBusy(false);
    if (input.current) input.current.value = "";
    startTransition(() => router.refresh());
  }

  return (
    <div className={clsx("relative", className)}>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => e.target.files?.length && upload(e.target.files)}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-line bg-paper px-[20px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-ink transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
      >
        <ImageIcon size={18} />
        {busy ? "Nahrávám…" : "Nahrát podklady"}
      </button>
      {error && (
        <p role="alert" className="absolute top-[50px] right-0 w-[320px] text-right text-[13px] leading-[18px] font-medium text-[var(--state-changes-fg)]">
          {error}
        </p>
      )}
    </div>
  );
}
