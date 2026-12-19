export const NETWORKS = ["instagram", "facebook", "linkedin", "tiktok"] as const;
export type Network = (typeof NETWORKS)[number];

export const NETWORK_LABEL: Record<Network, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
};

/** Post states from the prototype ("Stav / …"). */
export const POST_STATES = [
  "published",
  "scheduled",
  "pending_approval",
  "draft",
  "changes_requested",
  "awaiting_confirmation",
] as const;
export type PostState = (typeof POST_STATES)[number];

export const POST_STATE_LABEL: Record<PostState, string> = {
  published: "Vydáno",
  scheduled: "V plánu",
  pending_approval: "Ke schválení",
  draft: "Koncept",
  changes_requested: "K úpravě",
  awaiting_confirmation: "Čeká na potvrzení",
};

/** Shorter labels where the calendar has little room ("Ke schv." in the month grid). */
export const POST_STATE_SHORT_LABEL: Record<PostState, string> = {
  ...POST_STATE_LABEL,
  pending_approval: "Ke schv.",
  awaiting_confirmation: "Potvrzení",
};

/** Media format of a variant ("Formát" in the post list). */
export const POST_FORMATS = ["photo", "carousel", "reel", "video"] as const;
export type PostFormat = (typeof POST_FORMATS)[number];

export const POST_FORMAT_LABEL: Record<PostFormat, string> = {
  photo: "Fotka",
  carousel: "Karusel",
  reel: "Reel",
  video: "Video",
};

/** One network variant of a post placed in the plan. */
export type PlannedPost = {
  id: string;
  title: string;
  network: Network;
  /** Local date in the workspace time zone, YYYY-MM-DD. */
  date: string;
  /** Local time, HH:MM. */
  time: string;
  state: PostState;
  format: PostFormat;
  /** Thumbnail URL. */
  image: string;
};

/** A planned post with what its detail page shows ("Detail příspěvku / Kalendář"). */
export type PostDetail = PlannedPost & {
  caption: string;
  /** Brand profile the variant is published from, e.g. "Sever Outdoor". */
  account: string;
  location: string;
};

/**
 * Picture of a post in the library and previews: a photo, a photo with the night-sky overlay
 * ("Noc pod hvězdami") or a typographic tile such as "DENÍK VÝPRAV".
 */
export type PostMedia =
  | { kind: "photo"; src: string }
  | { kind: "night"; src: string }
  | { kind: "tile"; lines: [string, string]; icon: "mountain" | "layers" };

/** A card in "Knihovna obsahu". `meta` is shown as "Instagram  /  Reel". */
export type LibraryItem = {
  id: string;
  title: string;
  meta: [string, string];
  state: PostState;
  media: PostMedia;
  /** Where the card opens: the post detail, or the editor for a draft without a date. */
  href: string;
};

/** An alternative caption offered in "Upravit text" ("Otázka pro publikum", "Praktický tip"). */
export type TextOption = { id: string; title: string; text: string; /** "Použít otázku" */ action: string };

/** One network's version of a post in the editor ("Varianta"). */
export type PostVariant = {
  network: Network;
  format: PostFormat;
  /** Aspect ratio as the design writes it, e.g. "9∶16". */
  ratio: string;
  /** Publication time HH:MM on the post's date, in the workspace time zone. */
  time: string;
  text: string;
  /** Other captions to choose from; the first one is the variant's text. */
  textOptions?: TextOption[];
  /** The attached file: "sever-noc-reel.mp4", "1 080 × 1 920 px", "MP4". */
  file: { name: string; size: string; type: string };
  /** Length of a video, "0:18". */
  duration?: string;
};

/** A post being prepared from a brief ("Zadání") into variants for each network. */
export type PostDraft = {
  id: string;
  title: string;
  campaign: string;
  /** Brand the post speaks for: "Sever Outdoor". */
  brand: string;
  /** Who wrote the brief (also in the genitive, "Námět od Kláry Veselé"), and who approves the post. */
  author: string;
  authorGenitive: string;
  approver: string;
  /** YYYY-MM-DD in the workspace time zone. */
  date: string;
  brief: string;
  media: PostMedia;
  /** Profile the post is published from, per network: "sever.outdoor", "Sever Outdoor". */
  profile: Partial<Record<Network, { name: string; detail: string }>>;
  variants: PostVariant[];
};
