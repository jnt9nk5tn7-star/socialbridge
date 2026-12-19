import type { Network } from "@/lib/domain";
import type { PostFormat } from "./types";
import type { AvatarTone, Member } from "./types";

export type PersonRow = {
  id: string;
  full_name: string;
  full_name_genitive: string | null;
  feminine: boolean | null;
  name_forms: Record<string, string> | null;
  avatar_tone: string | null;
};

const TONES: AvatarTone[] = ["hint", "lilac", "mint", "espresso"];

/** A guess for Czech names without stored forms: surnames ending in -á are feminine. */
function guessFeminine(fullName: string) {
  const last = fullName.trim().split(/\s+/).pop() ?? "";
  return /á$/i.test(last);
}

/**
 * Member from a profile. Name forms the person (or an admin) filled in win; without them the
 * first name stands in for every case, which reads correctly in most UI sentences.
 */
export function toMember(p: PersonRow | null | undefined, jobTitle?: string | null): Member {
  const name = p?.full_name?.trim() || "Neznámý člen";
  const parts = name.split(/\s+/);
  const forms = p?.name_forms ?? {};
  const firstName = forms.firstName ?? parts[0];
  const tone = (TONES as string[]).includes(p?.avatar_tone ?? "")
    ? (p!.avatar_tone as AvatarTone)
    : TONES[[...(p?.id ?? name)].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
  return {
    name,
    initials: parts.slice(0, 2).map((x) => x[0]?.toUpperCase() ?? "").join(""),
    ...(jobTitle ? { role: jobTitle } : {}),
    feminine: p?.feminine ?? guessFeminine(name),
    tone,
    firstName,
    firstNameGenitive: forms.firstNameGenitive ?? firstName,
    firstNameDative: forms.firstNameDative ?? firstName,
    nameAccusative: forms.nameAccusative ?? name,
  };
}

const NETWORK_NAME: Record<Network, string> = { instagram: "Instagram", facebook: "Facebook", linkedin: "LinkedIn", tiktok: "TikTok" };
const FORMAT_NAME: Record<PostFormat, string> = { photo: "", carousel: "Karusel", reel: "Reel", video: "Video", story: "Stories" };

/** "Instagram Reel", "Instagram Stories", "LinkedIn". */
export function formatName(network: Network, format: PostFormat) {
  return [NETWORK_NAME[network], FORMAT_NAME[format]].filter(Boolean).join(" ");
}

/** The feed's sentence: "Klára poslala ke schválení", "Jakub schválil příspěvek". */
export function activityText(kind: string, who: Member, data: Record<string, unknown> = {}): string {
  const a = who.feminine ? "a" : "";
  const n = who.firstName;
  const net = typeof data.network === "string" && data.network in NETWORK_NAME ? NETWORK_NAME[data.network as Network] : "";
  switch (kind) {
    case "submitted":
      return `${n} poslal${a} ke schválení`;
    case "approved":
      return `${n} schválil${a} příspěvek`;
    case "changes_requested":
      return `${n} vrátil${a} příspěvek k úpravě`;
    case "scheduled":
      return `${n} naplánoval${a} příspěvek`;
    case "unscheduled":
      return `${n} vrátil${a} příspěvek do konceptu`;
    case "commented":
      return `${n} přidal${a} komentář`;
    case "awaiting_manual":
      return `${n} dostal${a} připomínku`;
    case "confirmed":
      return `${n} potvrdil${a} zveřejnění`;
    case "published":
      return "Příspěvek vyšel";
    case "variant_published":
      return net ? `Vyšlo na ${net}` : "Příspěvek vyšel";
    case "publish_failed":
      return net ? `Publikace na ${net} selhala` : "Publikace selhala";
    default:
      return `${n}: ${kind}`;
  }
}
