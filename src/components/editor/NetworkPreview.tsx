import Link from "next/link";
import type { ReactNode } from "react";
import { BookmarkIcon, ChatIcon, HeartIcon, MountainIcon, PlayIcon, SendIcon } from "@/components/icons";
import { PostMediaView } from "@/components/post/PostMediaView";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import type { Network, PostMedia } from "@/lib/domain";

type PreviewProps = {
  profile: { name: string; detail: string };
  text: string;
  media: PostMedia;
  /** Video length shown on the picture, "0:18". */
  duration?: string;
  /** Where clicking the picture leads (the full-height preview). */
  mediaHref?: string;
};

/** Profile row shared by both previews: round brand logo, name, detail and the network badge. */
function ProfileRow({ network, profile, width }: { network: Network; profile: PreviewProps["profile"]; width: number }) {
  return (
    <>
      <span className="absolute top-[14px] left-[17px] flex size-[36px] items-center justify-center rounded-[18px] bg-avatar text-primary">
        <MountainIcon strokeWidth={1.54167} />
      </span>
      <span className="absolute top-[12px] left-[64px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
        {profile.name}
      </span>
      <span className="absolute top-[33px] left-[64px] text-[12px] leading-[17px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted">
        {profile.detail}
      </span>
      <NetworkBadge network={network} size={23} className="absolute top-[20px]" style={{ left: width - 45 }} />
    </>
  );
}

function Picture({
  href,
  className,
  style,
  children,
}: {
  href?: string;
  className: string;
  style: React.CSSProperties;
  children: ReactNode;
}) {
  return href ? (
    <Link href={href} aria-label="Celý formát" className={className} style={style}>
      {children}
    </Link>
  ) : (
    <div className={className} style={style}>
      {children}
    </div>
  );
}

/**
 * "Náhled / Instagram" (Figma 7:399 at 431 px, 7:678 at 466 px): profile, square-ish picture
 * with the video length, reactions and the caption. The card grows with the picture.
 */
export function InstagramPreview({
  width,
  mediaHeight,
  profile,
  text,
  media,
  duration,
  mediaHref,
}: PreviewProps & { width: number; mediaHeight: number }) {
  const below = 65 + mediaHeight;
  return (
    <article
      aria-label="Náhled na Instagramu"
      className="relative rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
      style={{ width, height: below + 146 }}
    >
      <ProfileRow network="instagram" profile={profile} width={width} />
      <Picture href={mediaHref} className="absolute top-[65px] left-[-1px] block" style={{ width, height: mediaHeight }}>
        <PostMediaView media={media} stars="feed" sizes={`${width}px`} className="size-full">
          {duration && (
            <span className="absolute top-[16px] flex h-[28px] w-[67px] items-center gap-[6px] rounded-[10px] bg-[var(--video-chip)] px-[9px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] text-[var(--on-video-chip)]" style={{ left: width - 84 }}>
              <PlayIcon size={13} />
              {duration}
            </span>
          )}
        </PostMediaView>
      </Picture>
      <div aria-hidden="true" className="absolute left-[17px] flex h-[34px] items-center gap-[16px] text-ink" style={{ top: below + 9, width: width - 36 }}>
        <HeartIcon />
        <ChatIcon size={21} strokeWidth={1.05} />
        <SendIcon />
        <BookmarkIcon size={21} className="absolute top-[6px]" style={{ left: width - 60 }} />
      </div>
      <p
        className="absolute left-[17px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] text-text"
        style={{ top: below + 51, width: width - 36 }}
      >
        {text}
      </p>
    </article>
  );
}

/**
 * "Náhled / LinkedIn" (Figma 7:578 at 431 px, 7:954 at 466 px): company page, text above the
 * picture, reactions in words. The card grows with the picture.
 */
export function LinkedInPreview({
  width = 431,
  mediaHeight = 360,
  profile,
  text,
  media,
  mediaHref,
}: PreviewProps & { width?: number; mediaHeight?: number }) {
  return (
    <article
      aria-label="Náhled na LinkedInu"
      className="relative rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
      style={{ width, height: 181 + mediaHeight + 61 }}
    >
      <ProfileRow network="linkedin" profile={profile} width={width} />
      <p
        className="absolute top-[69px] left-[17px] text-[15px] leading-[22px] font-medium tracking-[-0.014em] text-text"
        style={{ width: width - 36 }}
      >
        {text}
      </p>
      <Picture href={mediaHref} className="absolute top-[181px] left-[-1px] block" style={{ width, height: mediaHeight }}>
        <PostMediaView media={media} stars="feed" sizes={`${width}px`} className="size-full" />
      </Picture>
      <div
        aria-hidden="true"
        className="absolute left-[20px] flex h-[30px] items-center justify-between text-[13px] leading-[18px] font-semibold tracking-[-0.004em] whitespace-nowrap text-muted"
        style={{ top: 181 + mediaHeight + 13, width: width - 42 }}
      >
        <span>Líbí se mi</span>
        <span>Komentovat</span>
        <span>Sdílet</span>
      </div>
    </article>
  );
}
