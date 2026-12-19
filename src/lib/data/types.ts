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
export type PostFormat = "photo" | "carousel" | "reel" | "video";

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
