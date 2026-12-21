import clsx from "clsx";
import Image from "next/image";
import { LayersIcon, MountainIcon } from "@/components/icons";
import type { PostMedia } from "@/lib/domain";

type Star = [left: number, top: number, big: boolean];

/**
 * Stars of "Noc pod hvězdami" (Figma "Médium / 8"), as % of the picture: [left, top, big].
 * Big stars are 2.2 px and small ones 1.2 px at every size, as in the prototype.
 * Cards and full-height previews use this layout…
 */
const CARD_STARS: Star[] = [
  [23, 3, true],
  [71, 33, false],
  [48, 36, false],
  [47, 12, false],
  [68, 2, true],
  [18, 6, false],
  [83, 24, false],
  [77, 15, false],
  [93, 20, true],
  [38, 39, false],
  [5, 31, false],
  [87, 37, false],
  [5, 16, true],
  [38, 9, false],
  [93, 16, false],
  [77, 37, false],
  [83, 31, true],
  [18, 39, false],
  [68, 20, false],
  [47, 15, false],
  [48, 24, true],
  [71, 6, false],
  [23, 2, false],
  [90, 12, false],
];

/** …the network previews in the editor use this one, and the editor thumbnail its first seven. */
const FEED_STARS: Star[] = [
  [56.6, 24.85, true],
  [15.09, 31.39, false],
  [61.08, 40.2, false],
  [38.12, 19.04, false],
  [94.83, 32.22, true],
  [94.27, 36.9, false],
  [90.41, 19.88, false],
  [69.63, 5.21, false],
  [7.25, 9.9, true],
  [75.58, 26.3, false],
  [71.82, 32.6, false],
  [32.9, 8.35, false],
  [33, 23.52, true],
  [66.21, 9.28, false],
  [27.58, 23.03, false],
  [83.95, 28.62, false],
  [15.39, 3.31, true],
  [56.6, 33.86, false],
  [78.55, 10.29, false],
  [79.26, 8.81, false],
  [14.67, 38.52, true],
  [31, 11.44, false],
  [45.9, 25.52, false],
  [42.78, 38.71, false],
];

/** Small pictures in the approval screens keep the card layout's first seven stars. */
const STARS = { card: CARD_STARS, cardThumb: CARD_STARS.slice(0, 7), feed: FEED_STARS, thumb: FEED_STARS.slice(0, 7) } as const;

/**
 * A post's picture filling its box. The typographic tile uses container units, so it looks the
 * same on a 297 px card and in a 47 px thumbnail; the stars keep their pixel size.
 */
export function PostMediaView({
  media,
  sizes,
  className,
  priority,
  stars = "card",
  style,
  children,
}: {
  media: PostMedia;
  /** `sizes` for the photo, e.g. "297px". */
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Which star layout the night sky uses. */
  stars?: keyof typeof STARS;
  style?: React.CSSProperties;
  /** Overlays drawn above the picture, such as the video length. */
  children?: React.ReactNode;
}) {
  if (media.kind === "tile") {
    const Icon = media.icon === "mountain" ? MountainIcon : LayersIcon;
    return (
      <div className={clsx("@container relative overflow-hidden bg-[var(--espresso)]", className)} style={style}>
        <p className="absolute top-[10.44cqw] left-[9cqw] text-[16.84cqw] leading-[16.84cqw] font-black tracking-[-0.04em] whitespace-nowrap text-[var(--apricot)]">
          {media.lines[0]}
          <br />
          {media.lines[1]}
        </p>
        <Icon
          aria-hidden="true"
          className="absolute top-[7.18cqw] left-[78cqw] size-[13cqw] text-[#d3f785]"
          strokeWidth={1.75}
        />
      </div>
    );
  }

  return (
    <div className={clsx("@container relative overflow-hidden", className)} style={style}>
      {/* Stored media come as signed URLs (valid for an hour): shown as they are, not through the optimizer. */}
      {media.src ? (
        <Image src={media.src} alt="" fill sizes={sizes} priority={priority} unoptimized={/^https?:/.test(media.src)} className="object-cover" />
      ) : (
        <div className="absolute inset-0 bg-well" />
      )}
      {media.kind === "night" && (
        <div aria-hidden="true" className="absolute inset-0">
          <div className="absolute inset-0 bg-[var(--night)] opacity-52" />
          {STARS[stars].map(([left, top, big], i) => (
            <span
              key={i}
              className={clsx("absolute rounded-[1px] bg-[var(--star)] opacity-65", big ? "size-[2.2px]" : "size-[1.2px]")}
              style={{ left: `${left}%`, top: `${top}%` }}
            />
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
