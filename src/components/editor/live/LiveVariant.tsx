"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveVariantAction } from "@/app/(app)/prispevky/actions";
import { BookmarkIcon, ClockIcon, SmallTickIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate, weekdayShortDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat, type PostMedia } from "@/lib/domain";
import type { PostFormatValue } from "@/lib/supabase/database.types";
import { EditorHeader } from "../EditorHeader";
import { InstagramPreview, LinkedInPreview } from "../NetworkPreview";
import { PostStepper } from "../PostStepper";
import { duration, LIVE, liveSteps, NETWORK_FORMATS, pixels, ratio } from "./shared";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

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

/**
 * "08 / Instagram · Reel", "09 / LinkedIn · Fotka" on real data: the variant's text and format
 * are edited in place, the times in "Termíny vydání", the preview follows the text.
 */
export function LiveVariant({
  post,
  variantId,
  author,
  approver,
}: {
  post: EditorPost;
  variantId: string;
  author: string;
  approver: string;
}) {
  const variant = post.variants.find((v) => v.id === variantId) ?? post.variants[0];
  const [caption, setCaption] = useState(variant.caption);
  const [format, setFormat] = useState<PostFormat>(variant.format as PostFormat);
  const [time, setTime] = useState(variant.time || "09:00");
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const file = post.media[0];
  const media = previewMedia(post);
  const profile = { name: (variant.account.handle ?? variant.account.name).replace(/^@/, ""), detail: variant.account.name };
  const formats = NETWORK_FORMATS[variant.network];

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
    <>
      <EditorHeader
        backHref={LIVE.brief(post.id)}
        backLabel="Zpět na zadání"
        title={post.title}
        subtitle={`${post.date ? longDate(fromKey(post.date), true) : "Bez termínu"}`}
        actionsTop={12}
        actions={
          <>
            <button
              type="button"
              onClick={() => save("stay")}
              disabled={pending}
              className={clsx(
                "flex h-11 w-[175px] items-center justify-center gap-2 rounded-[12px] border border-line bg-paper text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-ink transition-colors duration-200 hover:bg-hint disabled:opacity-70",
                FOCUS,
              )}
            >
              <BookmarkIcon size={18} strokeWidth={2.2167} />
              {saved ? "Uloženo" : "Uložit koncept"}
            </button>
            <button
              type="button"
              onClick={() => save("terms")}
              disabled={pending}
              className={clsx(
                "inline-flex h-11 w-[236px] items-center justify-center gap-2 rounded-[12px] bg-primary px-[22px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-on-primary shadow-[var(--shadow-button)] transition-[filter] duration-200 hover:brightness-[1.06] disabled:opacity-70",
                FOCUS,
              )}
            >
              <ClockIcon size={18} strokeWidth={1.10833} />
              Vybrat termíny
            </button>
          </>
        }
      />
      <PostStepper
        className="mt-[15px]"
        steps={liveSteps({ id: post.id, author, content: NETWORK_LABEL[variant.network], date: post.date, approver, firstVariant: { network: variant.network, id: variant.id } })}
        active={1}
        fullHref={LIVE.timeline(post.id)}
      />

      <div className="mt-[20px] flex gap-[20px]">
        <section aria-labelledby="varianty" className="relative min-h-[710px] w-[783px] shrink-0 rounded-[20px] border border-line bg-paper px-[27px] pt-[24px] pb-[27px] shadow-[var(--shadow-card)]">
          <h2 id="varianty" className="text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            Varianty příspěvku
          </h2>
          <nav aria-label="Varianty" className="mt-[20px] flex min-h-[61px] w-[727px] flex-wrap items-center gap-[5px] rounded-[14px] bg-well p-[5px]">
            {post.variants.map((item) => {
              const active = item.id === variant.id;
              const content = (
                <>
                  <NetworkBadge network={item.network} />
                  <span className={clsx("truncate text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap", active ? "text-primary" : "text-text")}>
                    {NETWORK_LABEL[item.network]}
                  </span>
                  <span className="text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted">
                    {POST_FORMAT_LABEL[(active ? format : item.format) as PostFormat] ?? ""}
                  </span>
                  <span className={clsx("ml-auto text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap", active ? "text-primary" : "text-muted")}>
                    {active ? time : item.time}
                  </span>
                </>
              );
              const classes = "relative flex h-[51px] w-[356px] shrink-0 items-center gap-[12px] rounded-[11px] px-[14px]";
              return active ? (
                <div key={item.id} aria-current="page" className={clsx(classes, "border border-line bg-segment-active")}>
                  {content}
                </div>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => save({ variantId: item.id, network: item.network })}
                  className={clsx(classes, "text-left transition-colors duration-200 hover:bg-paper", FOCUS)}
                >
                  {content}
                </button>
              );
            })}
          </nav>

          <div className="mt-[32px] flex items-center justify-between">
            <label htmlFor="caption" className="text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
              Text pro {NETWORK_LABEL[variant.network]}
            </label>
            <span className="text-[13px] leading-[18px] font-semibold text-muted">
              {caption.length.toLocaleString("cs-CZ")} / {LIMIT[variant.network].toLocaleString("cs-CZ")}
            </span>
          </div>
          <textarea
            id="caption"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={LIMIT[variant.network]}
            placeholder={`Napiš text pro ${NETWORK_LABEL[variant.network]}.`}
            className="mt-[14px] h-[133px] w-[727px] resize-none rounded-[13px] border border-line bg-field px-[18px] py-[16px] text-[17px] leading-[27px] font-medium tracking-[-0.014em] text-ink transition-colors outline-none placeholder:text-muted focus-visible:border-primary"
          />

          <div className="mt-[17px] flex h-[84px] w-[727px] items-center gap-[16px] rounded-[13px] bg-well px-[12px]">
            <div className="h-[60px] w-[80px] shrink-0 overflow-hidden rounded-[8px] bg-paper">
              {file?.kind === "image" && file.url && (
                // eslint-disable-next-line @next/next/no-img-element -- signed URL
                <img src={file.url} alt="" className="size-full object-cover" />
              )}
            </div>
            <div className="flex w-[300px] shrink-0 flex-col gap-[4px]">
              <p className="truncate text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
                {file ? file.fileName : "Bez fotky nebo videa"}
              </p>
              <p className="text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
                {file ? [pixels(file.width, file.height), duration(file.durationMs) || (file.kind === "image" ? "Fotografie" : "Video")].filter(Boolean).join("   ·   ") : "Přidáš v zadání"}
              </p>
            </div>
            <label className="ml-auto flex items-center gap-2 text-[13px] leading-[18px] font-semibold text-muted">
              Formát
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as PostFormat)}
                className={clsx("h-[36px] rounded-[9px] border border-line bg-paper px-2 text-[14px] font-bold text-ink", FOCUS)}
              >
                {formats.map((f) => (
                  <option key={f} value={f}>
                    {POST_FORMAT_LABEL[f]}
                  </option>
                ))}
              </select>
            </label>
            {file && (
              <p className="flex h-[28px] items-center gap-[6px] rounded-[9px] bg-mint px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap text-green">
                <SmallTickIcon strokeWidth={1.07917} />
                {ratio(file.width, file.height) || "Soubor"}
              </p>
            )}
          </div>

          <span aria-hidden="true" className="mt-[23px] block h-px w-[727px] bg-line" />
          <div className="mt-[18px] flex items-center justify-between">
            <h3 className="text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">Termíny vydání</h3>
            <Link
              href={LIVE.terms(post.id)}
              className={clsx(
                "flex h-[39px] w-[201px] items-center justify-center rounded-[10px] bg-hint text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-pre text-primary transition-[filter] duration-200 hover:brightness-[0.97]",
                FOCUS,
              )}
            >
              {"Všechny termíny  →"}
            </Link>
          </div>
          <div className="mt-[16px] flex h-[68px] w-[727px] items-center gap-[12px] rounded-[13px] bg-well px-[16px]">
            <NetworkBadge network={variant.network} size={26} />
            <span className="flex w-[397px] shrink-0 flex-col gap-[2px]">
              <span className="truncate text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">{variant.account.name}</span>
              <span className="text-[13px] leading-[18px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
                {`${POST_FORMAT_LABEL[format]}${file ? `  ·  ${ratio(file.width, file.height)}` : ""}`}
              </span>
            </span>
            <span className="text-[14px] leading-[19px] font-semibold tracking-[-0.004em] whitespace-nowrap text-text">
              {post.date ? weekdayShortDate(fromKey(post.date)) : "Bez data"}
            </span>
            <input
              type="time"
              aria-label="Čas vydání"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={clsx("ml-auto h-[36px] w-[109px] rounded-[9px] border border-line bg-paper px-2 text-[15px] font-bold text-ink", FOCUS)}
            />
          </div>
          {error && (
            <p role="alert" className="mt-[14px] text-[14px] leading-[19px] font-semibold text-primary">
              {error}
            </p>
          )}
        </section>

        <section aria-labelledby="nahled" className="relative h-[710px] w-[541px] shrink-0">
          <h2 id="nahled" className="absolute top-[26px] left-[28px] text-[17px] leading-[23px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
            Náhled na síti
          </h2>
          <p className="absolute top-[21px] left-[365px] flex h-[28px] items-center rounded-[9px] border border-line bg-paper px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-pre text-text">
            {`${NETWORK_LABEL[variant.network]}  /  ${POST_FORMAT_LABEL[format]}`}
          </p>
          <div className="absolute top-[78px] left-[55px]">
            {variant.network === "linkedin" ? (
              <LinkedInPreview profile={profile} text={caption} media={media} />
            ) : (
              <InstagramPreview width={431} mediaHeight={391} profile={profile} text={caption} media={media} duration={duration(file?.durationMs ?? null) || undefined} />
            )}
          </div>
        </section>
      </div>
    </>
  );
}
