import type { Network } from "@/lib/domain";
import { ConnectorError } from "./errors";
import type { ContentFormat, PublishRequest } from "./types";

/** What each network accepts. The editor can use the same rules to warn before publishing. */
export const NETWORK_RULES: Record<
  Network,
  { captionMax: number; formats: readonly ContentFormat[]; carouselMax: number; needsMedia: boolean }
> = {
  instagram: { captionMax: 2200, formats: ["photo", "carousel", "reel", "video", "story"], carouselMax: 10, needsMedia: true },
  facebook: { captionMax: 63206, formats: ["photo", "carousel", "reel", "video", "text", "link"], carouselMax: 10, needsMedia: false },
  linkedin: { captionMax: 3000, formats: ["photo", "carousel", "video", "text", "link", "document"], carouselMax: 20, needsMedia: false },
  tiktok: { captionMax: 2200, formats: ["video", "reel", "photo", "carousel"], carouselMax: 35, needsMedia: true },
};

/** Problems that would make the network refuse the post, in Czech for the editor. */
export function contentProblems(network: Network, req: Pick<PublishRequest, "format" | "caption" | "media">): string[] {
  const rules = NETWORK_RULES[network];
  const problems: string[] = [];
  if (!rules.formats.includes(req.format)) problems.push(`Formát „${req.format}“ tahle síť nepodporuje.`);
  if ([...req.caption].length > rules.captionMax) problems.push(`Text je delší než ${rules.captionMax} znaků.`);
  if (rules.needsMedia && req.media.length === 0) problems.push("Příspěvek potřebuje obrázek nebo video.");
  const videos = req.media.filter((m) => m.kind === "video").length;
  if ((req.format === "reel" || req.format === "video") && videos !== 1) problems.push("Video příspěvek potřebuje právě jedno video.");
  if (req.format === "photo" && req.media.length > 1) problems.push("Fotka má jen jeden obrázek; víc obrázků je karusel.");
  if (req.format === "carousel" && (req.media.length < 2 || req.media.length > rules.carouselMax)) {
    problems.push(`Karusel potřebuje 2 až ${rules.carouselMax} médií.`);
  }
  return problems;
}

export function assertPublishable(network: Network, req: PublishRequest) {
  const problems = contentProblems(network, req);
  if (problems.length) throw new ConnectorError("invalid_content", problems.join(" "));
}
