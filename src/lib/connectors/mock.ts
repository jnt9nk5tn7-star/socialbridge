import { createHash } from "node:crypto";
import type { Network } from "@/lib/domain";
import { ConnectorError } from "./errors";
import { randomToken } from "./pkce";
import { assertPublishable } from "./rules";
import {
  KIND_OF_NETWORK,
  type AccountRef,
  type BusinessProfile,
  type Connector,
  type MetricsRequest,
  type MetricsResult,
  type PublishOutcome,
  type PublishRequest,
  type TokenSet,
} from "./types";

/**
 * A connector that never leaves the server: sign-in goes through /api/connections/mock/authorize,
 * publishing returns made-up ids and metrics grow day by day from a hash of the post id, so the
 * same post always shows the same numbers.
 *
 * Words in the caption trigger failures for testing:
 *   #mock-fail    temporary error (retried)       #mock-auth   expired login (profile needs renewal)
 *   #mock-reject  refused content (not retried)   #mock-slow   stays "processing" for one check
 */
export class MockConnector implements Connector {
  readonly kind = "mock" as const;
  readonly sandbox = true;
  readonly scopes = ["mock.publish", "mock.insights"] as const;

  constructor(
    readonly network: Network,
    private readonly appUrl: string,
  ) {}

  authorizationUrl({ state, redirectUri }: { state: string; redirectUri: string; codeChallenge: string }) {
    const url = new URL("/api/connections/mock/authorize", this.appUrl);
    url.searchParams.set("network", this.network);
    url.searchParams.set("state", state);
    url.searchParams.set("redirect_uri", redirectUri);
    return url.toString();
  }

  async connect({ code }: { code: string; redirectUri: string; codeVerifier: string }): Promise<BusinessProfile[]> {
    if (!code.startsWith("mock-")) throw new ConnectorError("auth_expired", "invalid mock authorization code");
    const tokens = (): TokenSet => this.newTokens();
    const meta: BusinessProfile[] = [
      { network: "facebook", kind: "facebook_page", externalId: "mock-fb-sever", name: "Sever Outdoor", handle: "severoutdoor", tokens: tokens() },
      { network: "instagram", kind: "instagram_business", externalId: "mock-ig-sever", name: "Sever Outdoor", handle: "@sever.outdoor", tokens: tokens() },
      { network: "facebook", kind: "facebook_page", externalId: "mock-fb-sever-shop", name: "Sever Shop", handle: "severshop", tokens: tokens() },
    ];
    switch (this.network) {
      case "facebook":
      case "instagram":
        return meta;
      case "linkedin":
        return [
          { network: "linkedin", kind: KIND_OF_NETWORK.linkedin, externalId: "urn:li:organization:900001", name: "Sever Outdoor s.r.o.", handle: "sever-outdoor", tokens: tokens() },
        ];
      case "tiktok":
        return [
          { network: "tiktok", kind: KIND_OF_NETWORK.tiktok, externalId: "mock-tt-sever", name: "Sever Outdoor", handle: "@sever.outdoor", tokens: tokens() },
        ];
    }
  }

  async refresh(_account: AccountRef, tokens: TokenSet): Promise<TokenSet | null> {
    if (!tokens.accessToken.startsWith("mock-")) throw new ConnectorError("auth_expired", "not a mock token");
    return this.newTokens();
  }

  async publish(req: PublishRequest): Promise<PublishOutcome> {
    this.checkToken(req.tokens);
    this.trigger(req.caption);
    assertPublishable(this.network, req);
    const externalId = `mock-${this.network}-${hash(req.idempotencyKey).slice(0, 12)}`;
    const slow = req.caption.includes("#mock-slow") || (this.network === "instagram" && ["reel", "video"].includes(req.format));
    if (slow || this.network === "tiktok") return { status: "processing", externalId, checkAfterSeconds: 30 };
    return this.published(externalId);
  }

  async checkPublish(req: PublishRequest, externalId: string): Promise<PublishOutcome> {
    this.checkToken(req.tokens);
    if (this.network === "tiktok" && req.settings.post_mode === "MEDIA_UPLOAD") {
      return { status: "awaiting_confirmation", externalId, checkAfterSeconds: 300 };
    }
    return this.published(externalId);
  }

  async fetchMetrics(req: MetricsRequest): Promise<MetricsResult> {
    this.checkToken(req.tokens);
    const now = Date.now();
    const posts = req.posts.map((p) => {
      const seed = parseInt(hash(p.externalId).slice(0, 8), 16);
      const days = Math.max(0, (now - p.publishedAt.getTime()) / 86_400_000);
      const growth = 1 - Math.exp(-(days + 0.25) / 2); // most of the reach comes in the first days
      const reach = Math.round((800 + (seed % 4200)) * growth);
      const views = Math.round(reach * (1.3 + (seed % 7) / 10));
      const likes = Math.round(reach * (0.04 + (seed % 5) / 100));
      const comments = Math.round(likes * 0.08);
      const shares = Math.round(likes * 0.05);
      const saves = this.network === "instagram" || this.network === "tiktok" ? Math.round(likes * 0.12) : undefined;
      const clicks = this.network === "linkedin" || this.network === "facebook" ? Math.round(reach * 0.015) : undefined;
      return {
        publicationId: p.publicationId,
        impressions: views,
        reach,
        views,
        likes,
        comments,
        shares,
        saves,
        clicks,
        raw: { mock: true, seed, days: Number(days.toFixed(2)) },
      };
    });
    const seed = parseInt(hash(req.account.externalId).slice(0, 6), 16);
    return {
      posts,
      account: { followers: 4000 + (seed % 9000) + Math.floor(now / 86_400_000) % 50, reach: 900 + (seed % 2500), raw: { mock: true } },
    };
  }

  private published(externalId: string): PublishOutcome {
    return { status: "published", externalId, permalink: `https://example.com/${this.network}/${externalId}`, publishedAt: new Date() };
  }

  private newTokens(): TokenSet {
    return {
      accessToken: `mock-${randomToken(12)}`,
      refreshToken: `mock-refresh-${randomToken(12)}`,
      expiresAt: new Date(Date.now() + 60 * 86_400_000),
      scopes: [...this.scopes],
    };
  }

  private checkToken(tokens: TokenSet) {
    if (!tokens.accessToken.startsWith("mock-")) throw new ConnectorError("auth_expired", "not a mock token");
  }

  private trigger(caption: string) {
    if (caption.includes("#mock-auth")) throw new ConnectorError("auth_expired", "mock: login expired");
    if (caption.includes("#mock-fail")) throw new ConnectorError("temporary", "mock: network unavailable");
    if (caption.includes("#mock-reject")) throw new ConnectorError("invalid_content", "mock: content refused");
  }
}

function hash(s: string) {
  return createHash("sha256").update(s).digest("hex");
}
