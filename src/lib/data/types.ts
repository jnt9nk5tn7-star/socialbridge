import type { Network, PostState } from "@/lib/domain";
import type {
  ConnectionStatus,
  PostFormatValue,
  PublicationStatus,
  SocialAccountKind,
} from "@/lib/supabase/database.types";

/**
 * Same shapes as the plan screens use on mock data (PlannedPost, PostFormat and MonthTheme in
 * src/lib/domain.ts and src/lib/demo.ts on feat/phase-2-plan). TypeScript compares them by shape,
 * so the screens can switch to these functions without changes; once phase 2 is merged these
 * become re-exports.
 */
export type PostFormat = "photo" | "carousel" | "reel" | "video" | "story";

/** One network variant of a post placed in the plan. */
export type PlannedPost = {
  /** The variant's id (one card per network). */
  id: string;
  title: string;
  network: Network;
  /** Local date in the workspace time zone, YYYY-MM-DD. */
  date: string;
  /** Local time, HH:MM. */
  time: string;
  state: PostState;
  format: PostFormat;
  /** Thumbnail URL (signed, valid for an hour); empty when the post has no picture. */
  image: string;
};

export type MonthTheme = { year: number; month: number; title: string; image: string };

export type SocialAccountSummary = {
  id: string;
  network: Network;
  kind: SocialAccountKind;
  name: string;
  handle: string | null;
  avatarUrl: string | null;
  status: ConnectionStatus;
  sandbox: boolean;
  tokenExpiresAt: string | null;
  lastPublishOkAt: string | null;
  lastAnalyticsSyncAt: string | null;
  lastError: string | null;
};

export type PostVariantDetail = {
  id: string;
  network: Network;
  socialAccountId: string;
  format: PostFormatValue;
  caption: string;
  firstComment: string | null;
  linkUrl: string | null;
  settings: Record<string, unknown>;
  publication: {
    status: PublicationStatus;
    permalink: string | null;
    publishedAt: string | null;
    lastError: string | null;
  } | null;
};

export type PostDetail = {
  id: string;
  workspaceId: string;
  title: string;
  state: PostState;
  scheduledAt: string | null;
  publishedAt: string | null;
  campaign: { id: string; name: string } | null;
  variants: PostVariantDetail[];
  media: { id: string; variantId: string | null; kind: string; url: string; altText: string; position: number }[];
  approvals: { requestedAt: string; requestedBy: string | null; decidedAt: string | null; decidedBy: string | null; decision: string | null; comment: string | null }[];
  comments: { id: string; authorId: string | null; body: string; createdAt: string }[];
};

export type PostResult = {
  publicationId: string;
  postId: string;
  title: string;
  network: Network;
  publishedAt: string | null;
  permalink: string | null;
  impressions: number | null;
  reach: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  clicks: number | null;
  engagement: number;
  capturedOn: string | null;
};

/** Editor shapes (PostDraft, PostVariant, TextOption, PostMedia in src/lib/domain.ts on feat/phase-2-plan). */
export type TextOption = { id: string; title: string; text: string; action: string; note?: string };

export type PostMedia =
  | { kind: "photo"; src: string }
  | { kind: "night"; src: string }
  | { kind: "tile"; lines: [string, string]; icon: "mountain" | "layers" };

export type PostVariant = {
  network: Network;
  format: PostFormat;
  /** e.g. "9∶16" */
  ratio: string;
  /** HH:MM on the post's date, in the workspace time zone. */
  time: string;
  text: string;
  textOptions?: TextOption[];
  /** "sever-noc-reel.mp4", "1 080 × 1 920 px", "MP4" */
  file: { name: string; size: string; type: string };
  /** "0:18" */
  duration?: string;
};

export type PostDraft = {
  id: string;
  title: string;
  campaign: string;
  brand: string;
  author: string;
  authorGenitive: string;
  approver: string;
  /** YYYY-MM-DD in the workspace time zone. */
  date: string;
  brief: string;
  media: PostMedia;
  profile: Partial<Record<Network, { name: string; detail: string }>>;
  variants: PostVariant[];
};

/** Approval shapes (Member, ReviewPost, TeamActivity, DraftApproval in src/lib/domain.ts on feat/phase-2-plan). */
export type AvatarTone = "hint" | "lilac" | "mint" | "espresso";

export type Member = {
  name: string;
  initials: string;
  role?: string;
  feminine: boolean;
  tone: AvatarTone;
  firstName: string;
  firstNameGenitive: string;
  firstNameDative: string;
  nameAccusative: string;
};

export type ReviewComment = { author: Member; text: string };

export type ReviewPost = {
  /** The post's id. */
  id: string;
  title: string;
  network: Network;
  format: PostFormat;
  formatName: string;
  date: string;
  time: string;
  profile: string;
  manual: boolean;
  owner: Member;
  approver: Member;
  decideBy?: { date: string; time: string };
  media: PostMedia;
  caption?: string;
  duration?: string;
  story?: { title: string; question: string };
  note: ReviewComment;
  returnComment?: ReviewComment;
};

export type TeamActivity = { who: Member; text: string; post: string; at: string };

export type DraftApproval = {
  approver: Member;
  author: Member;
  note: string;
  returned: { network: Network; comment: string };
  revision: { version: number; text: string };
};
