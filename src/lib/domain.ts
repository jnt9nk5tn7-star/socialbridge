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
  /** Only per network in the plan: the network refused the variant or every attempt failed. */
  "failed",
] as const;
export type PostState = (typeof POST_STATES)[number];

export const POST_STATE_LABEL: Record<PostState, string> = {
  published: "Vydáno",
  scheduled: "V plánu",
  pending_approval: "Ke schválení",
  draft: "Koncept",
  changes_requested: "K úpravě",
  awaiting_confirmation: "Čeká na potvrzení",
  failed: "Nevyšlo",
};

/** Shorter labels where the calendar has little room ("Ke schv." in the month grid). */
export const POST_STATE_SHORT_LABEL: Record<PostState, string> = {
  ...POST_STATE_LABEL,
  pending_approval: "Ke schv.",
  awaiting_confirmation: "Potvrzení",
};

/** Media format of a variant ("Formát" in the post list). */
export const POST_FORMATS = ["photo", "carousel", "reel", "video", "story", "text"] as const;
export type PostFormat = (typeof POST_FORMATS)[number];

export const POST_FORMAT_LABEL: Record<PostFormat, string> = {
  photo: "Fotka",
  carousel: "Karusel",
  reel: "Reel",
  video: "Video",
  story: "Příběh",
  text: "Jen text",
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
export type TextOption = {
  id: string;
  title: string;
  text: string;
  /** "Použít otázku" */
  action: string;
  /** "Co se mění" in "Porovnat texty": what this version does differently. */
  note?: string;
};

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

/** Median result of the profile's earlier posts published in one hour ("Medián podle hodiny"). */
export type HourResult = {
  /** Start of the hour, HH:MM. */
  hour: string;
  /** Median rate in percent, e.g. 4.2. */
  value: number;
  /** How many posts the median is taken from ("n = 7"). */
  count: number;
};

/**
 * Why a network gets its recommended publication time (O01, O03, O04): the hours compared,
 * the rate they are compared on, and the times offered in "Čas vydání" (41, 42).
 */
export type TimeAdvice = {
  /** Recommended time, HH:MM: the start of the best hour. */
  time: string;
  /** "uložení" or "prokliku": the rate the hours are compared on ("Míra uložení"). */
  metric: string;
  /** One sentence under the recommendation. */
  reason: string;
  hours: HourResult[];
  /** Pixels per percentage point of the bars, compact (O01) and full (O03, O04), as drawn in the prototype. */
  scale: { compact: number; full: number };
  /** Times offered in "Vyber čas vydání". */
  slots: string[];
  /** "18 podobných Reels": the posts the advice stands on ("Podklad"). */
  basis: string;
  /** "Co porovnáváme" and "Jak počítáme výsledek". */
  compared: string;
  method: string;
};

/** Publication plan of a draft: who decides and by when, and the advised time for each network. */
export type PublishPlan = {
  /** "Schvalovatel značky Sever" */
  approverRole: string;
  /** Approval deadline in the workspace time zone. */
  decideBy: { date: string; time: string };
  advice: Partial<Record<Network, TimeAdvice>>;
  /** Stages of "Časová osa příspěvku" that are not derived from the variants. */
  brief: { date: string; attachments: string };
  content: { date: string };
  results: { analyst: string; metrics: string };
};

/** One change in "Historie úprav" (O11), newest first. */
export type DraftChange = {
  /** YYYY-MM-DD, or null for the current state ("Teď"). */
  date: string | null;
  title: string;
  text: string;
  /** The page the change links to. */
  link: { label: string; to: "timeline" | "texts" | "brief" | "result" };
};

/** Colour of a person's initials circle in comments ("Profil / KV" lilac, "JČ" espresso, "MN" mint). */
export type AvatarTone = "hint" | "lilac" | "mint" | "espresso";

/**
 * A member of the workspace as the approval screens name them. Czech needs a few cases of
 * the name ("Poznámka od Kláry", "vrátí Kláře", "pro Kláru Veselou") and the gender of
 * past-tense verbs ("schválil", "poslala").
 */
export type Member = {
  name: string;
  initials: string;
  /** "Vedoucí marketingu" */
  role?: string;
  feminine: boolean;
  tone: AvatarTone;
  /** First name and its genitive and dative ("Klára", "Kláry", "Kláře"), full name in the accusative. */
  firstName: string;
  firstNameGenitive: string;
  firstNameDative: string;
  nameAccusative: string;
};

/** A comment on a post under review ("Komentář", "Zpětná vazba"). */
export type ReviewComment = { author: Member; text: string };

/**
 * A single post waiting for a decision in "Schvalování": approval of an automatic post
 * (14–17) or confirmation that a manual one went out (26, 27).
 */
export type ReviewPost = {
  id: string;
  title: string;
  network: Network;
  format: PostFormat;
  /** "Instagram Reel", "Instagram Stories": the subtitle and the stepper's "Příspěvek". */
  formatName: string;
  /** YYYY-MM-DD and HH:MM of publication, workspace time zone. */
  date: string;
  time: string;
  /** The profile it goes out from, as the network shows it ("sever.outdoor"). */
  profile: string;
  /** Manual posts are published by a person and confirmed here; the others go out automatically. */
  manual: boolean;
  /** Who wrote the post ("Autorka") or publishes it by hand ("Zodpovídá"). */
  owner: Member;
  approver: Member;
  /** Approval deadline, or for a manual post the moment the reminder went out. */
  decideBy?: { date: string; time: string };
  media: PostMedia;
  /** The text on a Reel's last frame, with the video length. */
  caption?: string;
  duration?: string;
  /** Title card of a story ("Pohled od jezera", "Kde tě zastihla první zima?"). */
  story?: { title: string; question: string };
  /** The owner's note to the approver. */
  note: ReviewComment;
  /** What the approver returns the post with (15, 16); manual posts are not returned. */
  returnComment?: ReviewComment;
};

/** One line of "Aktivita týmu" next to the approval queue. */
export type TeamActivity = {
  who: Member;
  /** "Klára poslala ke schválení" */
  text: string;
  post: string;
  /** Local date-time, YYYY-MM-DDTHH:MM. */
  at: string;
};

/**
 * The approval of a draft with variants for several networks (10–12, 53–55): who decides,
 * the author's note, and what happens when one variant is returned and rewritten.
 */
export type DraftApproval = {
  approver: Member;
  author: Member;
  /** "Prosím o kontrolu obou textů…" */
  note: string;
  /** The variant the approver returns in "Rozhodnout po sítích", with the comment. */
  returned: { network: Network; comment: string };
  /** The rewritten text of that variant ("Verze 2"). */
  revision: { version: number; text: string };
};

/**
 * What a network reported for one variant on the publication day (O06, O07, O09, O10):
 * published with its own id, still waiting for its time, sent without a confirmation,
 * or confirmed as failed with no copy on the profile.
 */
export type PublicationState = "published" | "scheduled" | "unconfirmed" | "missing";

/** Result of one variant 72 hours after publication (O08). */
export type VariantResult = {
  network: Network;
  /** "clicks": clicks out of impressions ("Míra prokliku"), "saves": saves out of reach ("Míra uložení"). */
  metric: "clicks" | "saves";
  /** Clicks or saves, and the impressions or reach they are counted from. */
  count: number;
  base: number;
  /** The usual rate this one is compared with ("Medián v 9 h", "Medián 6 Reels"), in %. */
  median: { label: string; rate: number };
};

/** "Výsledek po 72 hodinách": each variant's result and what to test next. */
export type PublicationReview = {
  results: VariantResult[];
  /** "Co otestovat příště" */
  nextTest: string;
};
