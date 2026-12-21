import type { Network } from "@/lib/domain";
import { ConnectorError } from "./errors";
import { form, requestJson } from "./http";
import { assertPublishable } from "./rules";
import type {
  BusinessProfile,
  CommonMetrics,
  Connector,
  FetchLike,
  MetricsRequest,
  MetricsResult,
  PostMetricsResult,
  PublishOutcome,
  PublishRequest,
  TokenSet,
} from "./types";

export type MetaConfig = {
  appId: string;
  appSecret: string;
  /** e.g. "v26.0" */
  graphVersion: string;
  /** true for an app in development mode (only its testers can sign in). */
  sandbox: boolean;
  fetch?: FetchLike;
};

/**
 * Facebook pages and Instagram professional accounts through one Meta app (Graph API, Facebook Login).
 * Signing in once lists the user's pages and the Instagram accounts linked to them; each profile
 * gets the page's access token, which does not expire when it comes from a long-lived user token.
 */
export class MetaConnector implements Connector {
  readonly kind = "live" as const;
  readonly sandbox: boolean;
  readonly scopes = [
    "pages_show_list",
    "pages_read_engagement",
    "pages_manage_posts",
    "read_insights",
    "business_management",
    "instagram_basic",
    "instagram_content_publish",
    "instagram_manage_insights",
    "instagram_manage_comments",
  ] as const;
  private readonly fetchFn: FetchLike;

  constructor(
    readonly network: Extract<Network, "instagram" | "facebook">,
    private readonly config: MetaConfig,
  ) {
    this.sandbox = config.sandbox;
    this.fetchFn = config.fetch ?? fetch;
  }

  private get graph() {
    return `https://graph.facebook.com/${this.config.graphVersion}`;
  }

  authorizationUrl({ state, redirectUri }: { state: string; redirectUri: string; codeChallenge: string }) {
    const url = new URL(`https://www.facebook.com/${this.config.graphVersion}/dialog/oauth`);
    url.searchParams.set("client_id", this.config.appId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("state", state);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", this.scopes.join(","));
    return url.toString();
  }

  async connect({ code, redirectUri }: { code: string; redirectUri: string; codeVerifier: string }): Promise<BusinessProfile[]> {
    const short = await this.get<{ access_token: string }>("/oauth/access_token", {
      client_id: this.config.appId,
      client_secret: this.config.appSecret,
      redirect_uri: redirectUri,
      code,
    });
    const long = await this.get<{ access_token: string; expires_in?: number }>("/oauth/access_token", {
      grant_type: "fb_exchange_token",
      client_id: this.config.appId,
      client_secret: this.config.appSecret,
      fb_exchange_token: short.access_token,
    });
    const pages = await this.get<{
      data: {
        id: string;
        name: string;
        access_token: string;
        picture?: { data?: { url?: string } };
        instagram_business_account?: { id: string; username?: string; name?: string; profile_picture_url?: string };
      }[];
    }>("/me/accounts", {
      access_token: long.access_token,
      fields: "id,name,access_token,picture{url},instagram_business_account{id,username,name,profile_picture_url}",
      limit: 100,
    });

    const profiles: BusinessProfile[] = [];
    for (const page of pages.data) {
      // Page tokens derived from a long-lived user token do not expire.
      const tokens: TokenSet = { accessToken: page.access_token, expiresAt: null, scopes: [...this.scopes] };
      profiles.push({
        network: "facebook",
        kind: "facebook_page",
        externalId: page.id,
        name: page.name,
        avatarUrl: page.picture?.data?.url ?? null,
        tokens,
      });
      const ig = page.instagram_business_account;
      if (ig) {
        profiles.push({
          network: "instagram",
          kind: "instagram_business",
          externalId: ig.id,
          name: ig.name ?? ig.username ?? page.name,
          handle: ig.username ? `@${ig.username}` : null,
          avatarUrl: ig.profile_picture_url ?? null,
          tokens,
        });
      }
    }
    return profiles;
  }

  /** Page tokens do not expire; a revoked one shows up as auth_expired when used. */
  async refresh(): Promise<TokenSet | null> {
    return null;
  }

  async publish(req: PublishRequest): Promise<PublishOutcome> {
    assertPublishable(this.network, req);
    return this.network === "instagram" ? this.publishInstagram(req) : this.publishFacebook(req);
  }

  async checkPublish(req: PublishRequest, externalId: string): Promise<PublishOutcome> {
    if (this.network !== "instagram") return { status: "published", externalId };
    return this.finishInstagram(req, externalId);
  }

  async fetchMetrics(req: MetricsRequest): Promise<MetricsResult> {
    return this.network === "instagram" ? this.instagramMetrics(req) : this.facebookMetrics(req);
  }

  // --- Instagram -----------------------------------------------------------------------------

  private async publishInstagram(req: PublishRequest): Promise<PublishOutcome> {
    const ig = req.account.externalId;
    const token = req.tokens.accessToken;
    let containerId: string;

    if (req.format === "carousel") {
      const children: string[] = [];
      for (const m of req.media) {
        const child = await this.post<{ id: string }>(`/${ig}/media`, {
          access_token: token,
          is_carousel_item: true,
          ...(m.kind === "video" ? { media_type: "VIDEO", video_url: m.url } : { image_url: m.url, alt_text: m.altText || undefined }),
        });
        children.push(child.id);
      }
      containerId = (await this.post<{ id: string }>(`/${ig}/media`, {
        access_token: token,
        media_type: "CAROUSEL",
        children: children.join(","),
        caption: req.caption,
      })).id;
    } else {
      const m = req.media[0];
      const isVideo = m.kind === "video";
      const mediaType = req.format === "story" ? "STORIES" : isVideo ? "REELS" : undefined;
      containerId = (await this.post<{ id: string }>(`/${ig}/media`, {
        access_token: token,
        media_type: mediaType,
        ...(isVideo ? { video_url: m.url } : { image_url: m.url, alt_text: m.altText || undefined }),
        caption: req.format === "story" ? undefined : req.caption,
      })).id;
    }
    return this.finishInstagram(req, containerId);
  }

  /** Publishes a container once Instagram has processed it. */
  private async finishInstagram(req: PublishRequest, containerId: string): Promise<PublishOutcome> {
    const token = req.tokens.accessToken;
    const container = await this.get<{ status_code?: string; status?: string }>(`/${containerId}`, {
      access_token: token,
      fields: "status_code,status",
    });
    if (container.status_code === "IN_PROGRESS") return { status: "processing", externalId: containerId, checkAfterSeconds: 30 };
    if (container.status_code === "ERROR" || container.status_code === "EXPIRED") {
      throw new ConnectorError("invalid_content", `Instagram media processing failed: ${container.status ?? container.status_code}`);
    }
    const published = await this.post<{ id: string }>(`/${req.account.externalId}/media_publish`, {
      access_token: token,
      creation_id: containerId,
    });
    const media = await this.get<{ permalink?: string; timestamp?: string }>(`/${published.id}`, {
      access_token: token,
      fields: "permalink,timestamp",
    }).catch(() => ({}) as { permalink?: string; timestamp?: string });
    if (req.firstComment) {
      await this.post(`/${published.id}/comments`, { access_token: token, message: req.firstComment }).catch(() => undefined);
    }
    return {
      status: "published",
      externalId: published.id,
      permalink: media.permalink ?? null,
      publishedAt: media.timestamp ? new Date(media.timestamp) : new Date(),
    };
  }

  private async instagramMetrics(req: MetricsRequest): Promise<MetricsResult> {
    const token = req.tokens.accessToken;
    const posts: PostMetricsResult[] = [];
    for (const p of req.posts) {
      try {
        const res = await this.get<InsightsAnswer>(`/${p.externalId}/insights`, {
          access_token: token,
          metric: "views,reach,likes,comments,shares,saved,total_interactions",
        });
        const v = insightValues(res);
        posts.push({
          publicationId: p.publicationId,
          views: v.views,
          impressions: v.views,
          reach: v.reach,
          likes: v.likes,
          comments: v.comments,
          shares: v.shares,
          saves: v.saved,
          raw: res as unknown as Record<string, unknown>,
        });
      } catch (e) {
        if (e instanceof ConnectorError && e.code === "auth_expired") throw e;
        posts.push({ publicationId: p.publicationId, raw: { error: e instanceof Error ? e.message : String(e) } });
      }
    }
    const profile = await this.get<{ followers_count?: number }>(`/${req.account.externalId}`, {
      access_token: token,
      fields: "followers_count",
    });
    return { posts, account: { followers: profile.followers_count, raw: profile } };
  }

  // --- Facebook ------------------------------------------------------------------------------

  private async publishFacebook(req: PublishRequest): Promise<PublishOutcome> {
    const page = req.account.externalId;
    const token = req.tokens.accessToken;
    let postId: string;

    if (req.media.length === 0) {
      postId = (await this.post<{ id: string }>(`/${page}/feed`, {
        access_token: token,
        message: req.caption,
        link: req.linkUrl || undefined,
      })).id;
    } else if (req.media[0].kind === "video") {
      const res = await this.post<{ id: string }>(`/${page}/videos`, {
        access_token: token,
        file_url: req.media[0].url,
        description: req.caption,
      });
      postId = res.id;
    } else if (req.media.length === 1) {
      const res = await this.post<{ id: string; post_id?: string }>(`/${page}/photos`, {
        access_token: token,
        url: req.media[0].url,
        message: req.caption,
        alt_text_custom: req.media[0].altText || undefined,
      });
      postId = res.post_id ?? res.id;
    } else {
      const ids: string[] = [];
      for (const m of req.media) {
        const photo = await this.post<{ id: string }>(`/${page}/photos`, {
          access_token: token,
          url: m.url,
          published: false,
          alt_text_custom: m.altText || undefined,
        });
        ids.push(photo.id);
      }
      const params: Record<string, string> = { access_token: token, message: req.caption };
      ids.forEach((id, i) => (params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id })));
      postId = (await this.post<{ id: string }>(`/${page}/feed`, params)).id;
    }

    if (req.firstComment) {
      await this.post(`/${postId}/comments`, { access_token: token, message: req.firstComment }).catch(() => undefined);
    }
    const info = await this.get<{ permalink_url?: string }>(`/${postId}`, { access_token: token, fields: "permalink_url" })
      .catch(() => ({}) as { permalink_url?: string });
    return { status: "published", externalId: postId, permalink: info.permalink_url ?? null, publishedAt: new Date() };
  }

  private async facebookMetrics(req: MetricsRequest): Promise<MetricsResult> {
    const token = req.tokens.accessToken;
    const posts: PostMetricsResult[] = [];
    for (const p of req.posts) {
      try {
        const counts = await this.get<{
          reactions?: { summary?: { total_count?: number } };
          comments?: { summary?: { total_count?: number } };
          shares?: { count?: number };
        }>(`/${p.externalId}`, {
          access_token: token,
          fields: "reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0),shares",
        });
        // post_impressions* were removed in 2026; media views are the replacement.
        const insights = await this.get<InsightsAnswer>(`/${p.externalId}/insights`, {
          access_token: token,
          metric: "post_total_media_view_unique,post_media_view,post_clicks",
        }).catch((e: unknown) => ({ data: [], error: e instanceof Error ? e.message : String(e) }) as InsightsAnswer);
        const v = insightValues(insights);
        posts.push({
          publicationId: p.publicationId,
          reach: v.post_total_media_view_unique,
          views: v.post_media_view,
          impressions: v.post_media_view,
          clicks: v.post_clicks,
          likes: counts.reactions?.summary?.total_count,
          comments: counts.comments?.summary?.total_count,
          shares: counts.shares?.count ?? 0,
          raw: { counts, insights },
        });
      } catch (e) {
        if (e instanceof ConnectorError && e.code === "auth_expired") throw e;
        posts.push({ publicationId: p.publicationId, raw: { error: e instanceof Error ? e.message : String(e) } });
      }
    }
    const page = await this.get<{ followers_count?: number; fan_count?: number }>(`/${req.account.externalId}`, {
      access_token: token,
      fields: "followers_count,fan_count",
    });
    return { posts, account: { followers: page.followers_count ?? page.fan_count, raw: page } };
  }

  // --- HTTP ----------------------------------------------------------------------------------

  private get<T>(path: string, params: Record<string, string | number | boolean | undefined>) {
    const url = `${this.graph}${path}?${form(params)}`;
    return requestJson<T>(this.fetchFn, url, { method: "GET" }, metaError);
  }

  private post<T>(path: string, params: Record<string, string | number | boolean | undefined>) {
    return requestJson<T>(
      this.fetchFn,
      `${this.graph}${path}`,
      { method: "POST", body: form(params), headers: { "content-type": "application/x-www-form-urlencoded" } },
      metaError,
    );
  }
}

type InsightsAnswer = { data: { name: string; values?: { value: unknown }[]; total_value?: { value: unknown } }[] };

function insightValues(res: InsightsAnswer): Partial<Record<string, number>> & CommonMetrics {
  const out: Record<string, number> = {};
  for (const item of res.data ?? []) {
    const raw = item.total_value?.value ?? item.values?.[item.values.length - 1]?.value;
    if (typeof raw === "number") out[item.name] = raw;
  }
  return out;
}

/** Graph API errors → connector errors (https://developers.facebook.com/docs/graph-api/guides/error-handling). */
export function metaError(status: number, body: unknown): ConnectorError {
  const err = (body as { error?: { code?: number; error_subcode?: number; message?: string; is_transient?: boolean } })?.error;
  const code = err?.code;
  const message = `Meta: ${err?.message ?? `HTTP ${status}`}`;
  const opts = { status, details: body };
  if (code === 190 || code === 102 || code === 10 || (code !== undefined && code >= 200 && code < 300)) {
    return new ConnectorError("auth_expired", message, opts);
  }
  if ([4, 17, 32, 613, 80001, 80002].includes(code ?? -1)) return new ConnectorError("rate_limited", message, opts);
  if (err?.is_transient || code === 1 || code === 2 || status >= 500) return new ConnectorError("temporary", message, opts);
  if (code === 100 || code === 9004 || code === 36003 || code === 352 || code === 9007) {
    return new ConnectorError("invalid_content", message, opts);
  }
  return new ConnectorError(status === 429 ? "rate_limited" : "permanent", message, opts);
}

