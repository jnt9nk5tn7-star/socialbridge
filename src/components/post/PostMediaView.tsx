import clsx from "clsx";
import Image from "next/image";
import { LayersIcon, MountainIcon } from "@/components/icons";
import type { PostMedia } from "@/lib/domain";

/**
 * Stars of "Noc pod hvězdami" (Figma "Médium / 8"), as % of the picture: [left, top, big].
 * Big stars are 2.2 px and small ones 1.2 px on the 297 px library card.
 */
const STARS: [number, number, boolean][] = [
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

/**
 * A post's picture filling its box. Sizes inside the night sky and the typographic tile are
 * container units, so the same media looks the same on a 297 px card and in a 47 px thumbnail.
 */
export function PostMediaView({
  media,
  sizes,
  className,
  priority,
}: {
  media: PostMedia;
  /** `sizes` for the photo, e.g. "297px". */
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  if (media.kind === "tile") {
    const Icon = media.icon === "mountain" ? MountainIcon : LayersIcon;
    return (
      <div className={clsx("@container relative overflow-hidden bg-[var(--espresso)]", className)}>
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
    <div className={clsx("@container relative overflow-hidden", className)}>
      <Image src={media.src} alt="" fill sizes={sizes} priority={priority} className="object-cover" />
      {media.kind === "night" && (
        <div aria-hidden="true" className="absolute inset-0 bg-[#14255f]/52">
          {STARS.map(([left, top, big], i) => (
            <span
              key={i}
              className={clsx("absolute rounded-[1px] bg-white/65", big ? "size-[0.74cqw]" : "size-[0.4cqw]")}
              style={{ left: `${left}%`, top: `${top}%` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
