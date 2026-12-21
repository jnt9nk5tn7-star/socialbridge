import type { Network } from "@/lib/domain";

/** Values of the post_format enum in the database. */
export type ContentFormat = "photo" | "carousel" | "reel" | "video" | "story" | "text" | "link" | "document";

/** Values of the social_account_kind enum: business profiles only, never personal ones. */
export type AccountKind = "facebook_page" | "instagram_business" | "linkedin_organization" | "tiktok_account";

export const KIND_OF_NETWORK: Record<Network, AccountKind> = {
  instagram: "instagram_business",
  facebook: "facebook_page",
  linkedin: "linkedin_organization",
  tiktok: "tiktok_account",
};

/** "live" talks to the network's API (in sandbox mode through a test app), "mock" never leaves the server. */
export type ConnectorKind = "live" | "mock";

export type TokenSet = {
  accessToken: string;
  refreshToken?: string | null;
  expiresAt?: Date | null;
  refreshExpiresAt?: Date | null;
  scopes?: string[];
};

/** A business profile the signed-in user may connect, with its own tokens. */
export type BusinessProfile = {
  network: Network;
  kind: AccountKind;
  externalId: string;
  name: string;
  handle?: string | null;
  avatarUrl?: string | null;
  tokens: TokenSet;
};

/** A connected profile as the worker knows it. */
export type AccountRef = {
  id: string;
  network: Network;
  kind: AccountKind;
  externalId: string;
  name: string;
  handle?: string | null;
  sandbox: boolean;
};

export type PublishMedia = {
  kind: "image" | "video" | "document";
  /** A URL the network can download, valid for at least an hour (a signed Storage URL). */
  url: string;
  mimeType: string;
  altText?: string;
  width?: number | null;
  height?: number | null;
  durationMs?: number | null;
};

export type PublishRequest = {
  account: AccountRef;
  tokens: TokenSet;
  format: ContentFormat;
  caption: string;
  firstComment?: string | null;
  linkUrl?: string | null;
  /** Network-specific options, e.g. { privacy_level: "SELF_ONLY" } for TikTok. */
  settings: Record<string, unknown>;
  media: PublishMedia[];
  /** Stable per publication, so a retry can be recognised. */
  idempotencyKey: string;
};

export type PublishOutcome =
  | { status: "published"; externalId: string; permalink?: string | null; publishedAt?: Date }
  /** Accepted but still being processed by the network; ask again with checkPublish. */
  | { status: "processing"; externalId: string; checkAfterSeconds: number }
  /** Waiting for the user to finish it in the network's app (TikTok inbox). */
  | { status: "awaiting_confirmation"; externalId: string; checkAfterSeconds: number };

/** The common metric set. Anything a network does not report stays undefined; the full answer goes to raw. */
export type CommonMetrics = {
  impressions?: number;
  reach?: number;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  clicks?: number;
};

export type PostMetricsResult = CommonMetrics & { publicationId: string; raw: Record<string, unknown> };

export type AccountMetricsResult = {
  /** YYYY-MM-DD in UTC; defaults to today. */
  day?: string;
  followers?: number;
  reach?: number;
  views?: number;
  profile_views?: number;
  raw: Record<string, unknown>;
};

export type MetricsRequest = {
  account: AccountRef;
  tokens: TokenSet;
  posts: { publicationId: string; externalId: string; publishedAt: Date }[];
};

export type MetricsResult = { posts: PostMetricsResult[]; account?: AccountMetricsResult };

/**
 * One network. Every connector, live or mock, has the same shape, so the rest of the app never
 * knows which one it talks to (SOCIAL_CONNECTORS_MODE and SOCIAL_CONNECTOR_<NETWORK> choose).
 */
export interface Connector {
  readonly network: Network;
  readonly kind: ConnectorKind;
  /** True when it talks to a test app (Meta development mode, TikTok sandbox) or is a mock. */
  readonly sandbox: boolean;
  readonly scopes: readonly string[];
  /** Where to send the user to sign in and grant access. */
  authorizationUrl(params: { state: string; redirectUri: string; codeChallenge: string }): string;
  /** Exchanges the callback code for tokens and lists the business profiles the user can connect. */
  connect(params: { code: string; redirectUri: string; codeVerifier: string }): Promise<BusinessProfile[]>;
  /** Renews the tokens before they run out; null when this network's token needs no renewal. */
  refresh(account: AccountRef, tokens: TokenSet): Promise<TokenSet | null>;
  publish(request: PublishRequest): Promise<PublishOutcome>;
  /** Follows up on a "processing" or "awaiting_confirmation" outcome. */
  checkPublish(request: PublishRequest, externalId: string): Promise<PublishOutcome>;
  fetchMetrics(request: MetricsRequest): Promise<MetricsResult>;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
