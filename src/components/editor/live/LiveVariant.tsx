"use client";

import clsx from "clsx";
import { useState, useTransition } from "react";
import { saveVariantAction } from "@/app/(app)/prispevky/actions";
import { BookmarkIcon, ChatIcon, ClockIcon, HeartIcon, ImageIcon, PencilIcon, SendIcon, SmallTickIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type Network, type PostFormat, type PostMedia } from "@/lib/domain";
import type { PostFormatValue } from "@/lib/supabase/database.types";
import { duration, LIVE, liveSteps, NETWORK_FORMATS, pixels, ratio } from "./shared";
import { buttonClass, Card, FlowPage, FOCUS, FormError, INPUT, LiveHeader, LiveStepper } from "./ui";

/** Character limits of the networks' captions. */
const LIMIT: Record<string, number> = { instagram: 2200, facebook: 63206, linkedin: 3000, tiktok: 2200 };

/** The picture the previews show: the first photo, or a tile for a video or a post without media. */
export function previewMedia(post: EditorPost): PostMedia {
  const image = post.media.find((m) => m.kind === "image");
  if (image?.url) return { kind: "photo", src: image.url };
  const video = post.media.find((m) => m.kind === "video");
  if (video) return { kind: "tile", lines: ["VIDEO", duration(video.durationMs) || "PŘÍSPĚVKU"], icon: "layers" };
  return { kind: "tile", lines: ["BEZ", "FOTKY"], icon: "mountain" };
}

/** How the post will look in the feed: text above the picture on LinkedIn and Facebook, below it elsewhere. */
export function FeedPreview({ post, network, name, detail, text, format }: { post: EditorPost; network: Network; name: string; detail: string; text: string; format: PostFormat }) {
  const file = post.media[0];
  const tall = format === "reel" || format === "story" || (network === "tiktok" && format === "video");
  const picture = (
    <div className={clsx("relative w-full overflow-hidden bg-well", tall ? "aspect-[9/16] max-h-[420px]" : "aspect-[4/5] max-h-[360px]")}>
      {file?.kind === "image" && file.url ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed URL
        <img src={file.url} alt="" className="size-full object-cover" />
      ) : file?.kind === "video" && file.url ? (
        <video src={file.url} className="size-full object-cover" muted playsInline />
      ) : (
        <span className="flex size-full flex-col items-center justify-center gap-1 text-[12px] font-semibold text-muted">
          <ImageIcon size={22} />
          Bez fotky nebo videa
        </span>
      )}
    </div>
  );
  const caption = (
    <p className={clsx("px-3 text-[13px] leading-[19px] font-medium whitespace-pre-line text-text", text ? "line-clamp-6" : "text-muted")}>
      {text || "Text se ukáže tady."}
    </p>
  );
  const textFirst = network === "linkedin" || network === "facebook";
  return (
    <article aria-label={`Náhled: ${NETWORK_LABEL[network]}`} className="overflow-hidden rounded-[14px] border border-line bg-paper">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span className="flex size-8 items-center justify-center rounded-full bg-avatar text-[13px] font-bold text-primary">{name.slice(0, 1).toUpperCase()}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[13px] leading-[18px] font-bold text-ink">{name}</span>
          <span className="truncate text-[11px] leading-[15px] font-medium text-muted">{detail}</span>
        </span>
        <NetworkBadge network={network} size={20} />
      </div>
      {textFirst ? (
        <>
          <div className="pb-2.5">{caption}</div>
          {(format !== "text" || file) && picture}
          <div aria-hidden="true" className="flex justify-between px-4 py-2.5 text-[12px] font-semibold text-muted">
            <span>Líbí se mi</span>
            <span>Komentovat</span>
            <span>Sdílet</span>
          </div>
        </>
      ) : (
        <>
          {picture}
          <div aria-hidden="true" className="flex items-center gap-3 px-3 py-2 text-ink">
            <HeartIcon />
            <ChatIcon size={19} strokeWidth={1.05} />
            <SendIcon />
            <BookmarkIcon size={19} className="ml-auto" />
          </div>
          <div className="pb-3">{caption}</div>
        </>
      )}
    </article>
  );
}

/**
 * "08 / Instagram · Reel", "09 / LinkedIn · Fotka" on real data: the variant's text and format
 * are edited here with a live preview beside them; the day and times come in the next step.
 */
export function LiveVariant({
  post,
  variantId,
  author,
  approver,
  aiTexts,
}: {
  post: EditorPost;
  variantId: string;
  author: string;
  approver: string;
  /** Whether "Upravit text" can ask AI for versions of the caption. */
  aiTexts: boolean;
}) {
  const variant = post.variants.find((v) => v.id === variantId) ?? post.variants[0];
  const [caption, setCaption] = useState(variant.caption);
  const [format, setFormat] = useState<PostFormat>(variant.format as PostFormat);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const file = post.media[0];
  const formats = NETWORK_FORMATS[variant.network];
  const time = variant.time || "09:00";

  function save(next: Parameters<typeof saveVariantAction>[1]) {
    setError(undefined);
    setSaved(false);
    startTransition(async () => {
      const result = await saveVariantAction({ postId: post.id, variantId: variant.id, caption, format: format as PostFormatValue, time }, next);
      if (result?.error) setError(result.error);
      else if (next === "stay") setSaved(true);
    });
  }

  return (
    <FlowPage>
      <LiveHeader
        backHref={LIVE.brief(post.id)}
        backLabel="Zpět na zadání"
        title={post.title}
        subtitle={post.date ? longDate(fromKey(post.date), true) : "Bez termínu"}
        actions={
          <>
            <button type="button" onClick={() => save("stay")} disabled={pending} className={buttonClass("secondary")}>
              <BookmarkIcon size={16} strokeWidth={2.2167} />
              {saved ? "Uloženo" : "Uložit koncept"}
            </button>
            <button type="button" onClick={() => save("terms")} disabled={pending} className={buttonClass("primary")}>
              <ClockIcon size={16} strokeWidth={1.10833} />
              Pokračovat na termíny
            </button>
          </>
        }
      />
      <LiveStepper
        steps={liveSteps({ id: post.id, author, content: NETWORK_LABEL[variant.network], date: post.date, approver, firstVariant: { network: variant.network, id: variant.id } })}
        active={1}
        fullHref={LIVE.timeline(post.id)}
      />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start">
        <Card labelledBy="varianty" className="min-w-0 flex-1">
          {post.variants.length > 1 && (
            <nav aria-label="Varianty" className="mb-4 flex flex-wrap gap-1 rounded-[12px] bg-well p-1">
              {post.variants.map((item) => {
                const active = item.id === variant.id;
                const content = (
                  <>
                    <NetworkBadge network={item.network} size={20} />
                    <span className={clsx("truncate text-[13px] leading-[18px] font-bold", active ? "text-primary" : "text-text")}>{item.account.name}</span>
                    <span className="text-[12px] leading-[17px] font-medium whitespace-nowrap text-muted">
                      {POST_FORMAT_LABEL[(active ? format : item.format) as PostFormat] ?? ""}
                    </span>
                  </>
                );
                const classes = "flex h-9 min-w-0 max-w-[280px] items-center gap-2 rounded-[9px] px-2.5";
                return active ? (
                  <div key={item.id} aria-current="page" className={clsx(classes, "border border-line bg-segment-active")}>
                    {content}
                  </div>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => save({ variantId: item.id, network: item.network })}
                    title="Uloží text a přepne na další síť"
                    className={clsx(classes, "text-left transition-colors duration-200 hover:bg-paper", FOCUS)}
                  >
                    {content}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-2">
            <NetworkBadge network={variant.network} size={22} />
            <h2 id="varianty" className="min-w-0 flex-1 truncate text-[16px] leading-[22px] font-bold tracking-[-0.02em] text-ink">
              {`${variant.account.name}`}
              <span className="font-medium text-muted">{`  ·  ${NETWORK_LABEL[variant.network]}`}</span>
            </h2>
            <label className="flex items-center gap-2 text-[12px] leading-[17px] font-semibold text-muted">
              Formát
              <select value={format} onChange={(e) => setFormat(e.target.value as PostFormat)} className={INPUT}>
                {formats.map((f) => (
                  <option key={f} value={f}>
                    {POST_FORMAT_LABEL[f]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4 flex items-center">
            <label htmlFor="caption" className="text-[14px] leading-[19px] font-bold text-ink">
              Text příspěvku
            </label>
            <span className="ml-auto text-[12px] leading-[17px] font-semibold text-muted">
              {caption.length.toLocaleString("cs-CZ")} / {LIMIT[variant.network].toLocaleString("cs-CZ")}
            </span>
            {aiTexts && (
              <button
                type="button"
                onClick={() => save("text")}
                disabled={pending}
                title="Uloží text a nabídne další verze podle zadání"
                className={clsx(
                  "ml-3 flex h-8 items-center gap-1.5 rounded-[9px] bg-hint px-3 text-[13px] leading-[18px] font-semibold text-primary transition-[filter] duration-200 hover:brightness-[0.97] disabled:opacity-60",
                  FOCUS,
                )}
              >
                <PencilIcon size={16} strokeWidth={1.10833} />
                Upravit text
              </button>
            )}
          </div>
          <textarea
            id="caption"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={LIMIT[variant.network]}
            placeholder={`Napiš text pro ${NETWORK_LABEL[variant.network]}.`}
            className="mt-2 h-[240px] w-full resize-y rounded-[10px] border border-line bg-field px-3 py-2.5 text-[15px] leading-[23px] font-medium text-ink transition-colors outline-none placeholder:text-muted focus-visible:border-primary"
          />

          <div className={clsx("mt-3 flex items-center gap-3 rounded-[12px] bg-well p-2", format === "text" && !file && "hidden")}>
            <div className="h-11 w-14 shrink-0 overflow-hidden rounded-[7px] bg-paper">
              {file?.kind === "image" && file.url && (
                // eslint-disable-next-line @next/next/no-img-element -- signed URL
                <img src={file.url} alt="" className="size-full object-cover" />
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate text-[13px] leading-[18px] font-bold text-ink">{file ? file.fileName : "Bez fotky nebo videa"}</p>
              <p className="truncate text-[12px] leading-[17px] font-medium text-muted">
                {file
                  ? [pixels(file.width, file.height), duration(file.durationMs) || (file.kind === "image" ? "Fotografie" : "Video")].filter(Boolean).join("  ·  ")
                  : "Fotku nebo video přidáš v zadání."}
              </p>
            </div>
            {file && ratio(file.width, file.height) && (
              <p className="flex h-7 items-center gap-1.5 rounded-[8px] bg-mint px-2.5 text-[12px] leading-[17px] font-bold whitespace-nowrap text-green">
                <SmallTickIcon strokeWidth={1.07917} />
                {ratio(file.width, file.height)}
              </p>
            )}
          </div>
          <div className="mt-3">
            <FormError>{error}</FormError>
          </div>
        </Card>

        <section aria-labelledby="nahled" className="w-full shrink-0 lg:w-[340px]">
          <h2 id="nahled" className="mb-2 flex items-center justify-between text-[13px] leading-[18px] font-bold text-ink">
            Náhled na síti
            <span className="font-medium text-muted">{`${NETWORK_LABEL[variant.network]} · ${POST_FORMAT_LABEL[format]}`}</span>
          </h2>
          <FeedPreview
            post={post}
            network={variant.network}
            name={(variant.account.handle ?? variant.account.name).replace(/^@/, "")}
            detail={variant.account.name}
            text={caption}
            format={format}
          />
        </section>
      </div>
    </FlowPage>
  );
}
