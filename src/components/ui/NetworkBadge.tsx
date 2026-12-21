import clsx from "clsx";
import type { CSSProperties } from "react";
import type { Network } from "@/lib/domain";

/**
 * "Síť / …" component. At 24 px the tile has a 7 px radius (Facebook is round);
 * the 18 px variant used in filters scales radius and glyph by 0.75.
 */
const TILE: Record<Network, string> = {
  instagram: "bg-instagram",
  facebook: "bg-facebook",
  linkedin: "bg-linkedin",
  tiktok: "bg-tiktok",
};

const GLYPH_RATIO: Record<Network, number> = {
  instagram: 21 / 24,
  facebook: 19 / 24,
  linkedin: 19 / 24,
  tiktok: 19 / 24,
};

export function NetworkBadge({
  network,
  size = 24,
  className,
  style,
}: {
  network: Network;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const radius = network === "facebook" ? size / 2 : (7 / 24) * size;
  const glyph = GLYPH_RATIO[network] * size;
  return (
    <span
      className={clsx("inline-flex shrink-0 items-center justify-center", TILE[network], className)}
      style={{ ...style, width: size, height: size, borderRadius: radius }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
      <img src={`/networks/${network}.svg`} alt="" width={glyph} height={glyph} />
    </span>
  );
}
