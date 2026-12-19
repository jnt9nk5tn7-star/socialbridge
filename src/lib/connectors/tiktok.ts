import { ConnectorError } from "./errors";
import { form, requestJson, secondsFromNow } from "./http";
import { assertPublishable } from "./rules";
import type {
  AccountRef,
  BusinessProfile,
  Connector,
  FetchLike,
  MetricsRequest,
  MetricsResult,
  PublishOutcome,
  PublishRequest,
  TokenSet,
} from "./types";

export type TikTokConfig = {
  clientKey: string;
  clientSecret: string;
  /** Sandbox app or an app not audited yet: everything is posted as private (SELF_ONLY). */
  sandbox: boolean;
  fetch?: FetchLike;
};

const API = "https://open.tiktokapis.com";
const SINGLE_CHUNK_MAX = 64 * 1024 * 1024;
const CHUNK = 10 * 1024 * 1024;

/**
 * TikTok Login Kit + Content Posting API (direct post). Videos are uploaded from our server
 * (FILE_UPLOAD), so no media domain has to be verified with TikTok; photo posts can only be
 * pulled from a URL, whose domain must be verified in the TikTok app (PULL_FROM_URL).
 */
export class TikTokConnector implements Connector {
  readonly network = "tiktok" as const;
  readonly kind = "live" as const;
  readonly sandbox: boolean;
  readonly scopes = ["user.info.basic", "user.info.profile", "user.info.stats", "video.publish", "video.upload", "video.list"] as const;
  private readonly fetchFn: FetchLike;

  constructor(private readonly config: TikTokConfig) {
    this.sandbox = config.sandbox;
    this.fetchFn = config.fetch ?? fetch;
  }

  authorizationUrl({ state, redirectUri }: { state: string; redirectUri: string; codeChallenge: string }) {
    const url = new URL("https://www.tiktok.com/v2/auth/authorize/");
    url.searchParams.set("client_key", this.config.clientKey);
    url.searchParams.set("scope", this.scopes.join(","));
    url.searchParams.set("response_type", "code");
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("state", state);
    return url.toString();
  }

  async connect({ code, redirectUri }: { code: string; redirectUri: string; codeVerifier: string }): Promise<BusinessProfile[]> {
    const tokens = await this.token({ grant_type: "authorization_code", code, redirect_uri: redirectUri });
    const info = await this.api<{ user: { open_id: string; display_name?: string; username?: string; avatar_url?: string } }>(
      "GET",
      "/v2/user/info/?fields=open_id,display_name,username,avatar_url",
      tokens.accessToken,
    );
    const u = info.user;
    return [
      {
        network: "tiktok",
        kind: "tiktok_account",
        externalId: u.open_id,
        name: u.display_name ?? u.username ?? "TikTok",
        handle: u.username ? `@${u.username}` : null,
        avatarUrl: u.avatar_url ?? null,
        tokens,
      },
    ];
  }

  async refresh(_account: AccountRef, tokens: TokenSet): Promise<TokenSet | null> {
    if (!tokens.refreshToken) throw new ConnectorError("auth_expired", "TikTok: no refresh token");
    return this.token({ grant_type: "refresh_token", refresh_token: tokens.refreshToken });
  }

  async publish(req: PublishRequest): Promise<PublishOutcome> {
    assertPublishable("tiktok", req);
    const token = req.tokens.accessToken;
    const creator = await this.api<{ privacy_level_options: string[]; comment_disabled?: boolean }>(
      "POST",
      "/v2/post/publish/creator_info/query/",
      token,
      {},
    );
    const wanted = (req.settings.privacy_level as string | undefined) ?? (this.sandbox ? "SELF_ONLY" : "PUBLIC_TO_EVERYONE");
    if (!creator.privacy_level_options.includes(wanted)) {
      throw new ConnectorError(
        "invalid_content",
        `TikTok: privacy "${wanted}" is not allowed for this account (${creator.privacy_level_options.join(", ")})`,
      );
    }
    const directPost = req.settings.post_mode !== "MEDIA_UPLOAD";
    const disableComment = Boolean(req.settings.disable_comment);

    if (req.media[0].kind === "video") {
      const video = await this.download(req.media[0].url);
      const chunked = video.byteLength > SINGLE_CHUNK_MAX;
      const chunkSize = chunked ? CHUNK : video.byteLength;
      const chunkCount = chunked ? Math.floor(video.byteLength / CHUNK) : 1;
      const init = await this.api<{ publish_id: string; upload_url: string }>(
        "POST",
        directPost ? "/v2/post/publish/video/init/" : "/v2/post/publish/inbox/video/init/",
        token,
        {
          ...(directPost
            ? {
                post_info: {
                  title: req.caption,
                  privacy_level: wanted,
                  disable_comment: disableComment,
                  disable_duet: Boolean(req.settings.disable_duet),
                  disable_stitch: Boolean(req.settings.disable_stitch),
                  brand_content_toggle: Boolean(req.settings.brand_content_toggle),
                  brand_organic_toggle: Boolean(req.settings.brand_organic_toggle),
                },
              }
            : {}),
          source_info: { source: "FILE_UPLOAD", video_size: video.byteLength, chunk_size: chunkSize, total_chunk_count: chunkCount },
        },
      );
      for (let i = 0; i < chunkCount; i++) {
        const start = i * chunkSize;
        const end = i === chunkCount - 1 ? video.byteLength : start + chunkSize;
        await this.upload(init.upload_url, video.subarray(start, end), start, video.byteLength, req.media[0].mimeType);
      }
      return { status: "processing", externalId: init.publish_id, checkAfterSeconds: 30 };
    }

    const init = await this.api<{ publish_id: string }>("POST", "/v2/post/publish/content/init/", token, {
      post_info: {
        title: req.caption.slice(0, 90),
        description: req.caption,
        privacy_level: wanted,
        disable_comment: disableComment,
        auto_add_music: true,
      },
      source_info: { source: "PULL_FROM_URL", photo_cover_index: 0, photo_images: req.media.map((m) => m.url) },
      post_mode: directPost ? "DIRECT_POST" : "MEDIA_UPLOAD",
      media_type: "PHOTO",
    });
    return { status: "processing", externalId: init.publish_id, checkAfterSeconds: 30 };
  }

  async checkPublish(req: PublishRequest, publishId: string): Promise<PublishOutcome> {
    const res = await this.api<{ status: string; fail_reason?: string; publicaly_available_post_id?: (string | number)[] }>(
      "POST",
      "/v2/post/publish/status/fetch/",
      req.tokens.accessToken,
      { publish_id: publishId },
    );
    switch (res.status) {
      case "PUBLISH_COMPLETE": {
        const postId = res.publicaly_available_post_id?.[0];
        // Private (SELF_ONLY) posts have no public id; keep the publish id.
        return { status: "published", externalId: postId ? String(postId) : publishId, permalink: null, publishedAt: new Date() };
      }
      case "SEND_TO_USER_INBOX":
        return { status: "awaiting_confirmation", externalId: publishId, checkAfterSeconds: 600 };
      case "FAILED":
        throw new ConnectorError("invalid_content", `TikTok: publishing failed (${res.fail_reason ?? "unknown"})`, { details: res });
      default:
        return { status: "processing", externalId: publishId, checkAfterSeconds: 30 };
    }
  }

  async fetchMetrics(req: MetricsRequest): Promise<MetricsResult> {
    const token = req.tokens.accessToken;
    const posts: MetricsResult["posts"] = [];
    const numeric = req.posts.filter((p) => /^\d+$/.test(p.externalId));
    for (let i = 0; i < numeric.length; i += 20) {
      const batch = numeric.slice(i, i + 20);
      const res = await this.api<{
        videos: { id: string; view_count?: number; like_count?: number; comment_count?: number; share_count?: number; share_url?: string }[];
      }>("POST", "/v2/video/query/?fields=id,view_count,like_count,comment_count,share_count,share_url", token, {
        filters: { video_ids: batch.map((p) => p.externalId) },
      });
      for (const v of res.videos ?? []) {
        const p = batch.find((x) => x.externalId === String(v.id));
        if (!p) continue;
        posts.push({
          publicationId: p.publicationId,
          views: v.view_count,
          impressions: v.view_count,
          likes: v.like_count,
          comments: v.comment_count,
          shares: v.share_count,
          raw: v as unknown as Record<string, unknown>,
        });
      }
    }
    const info = await this.api<{ user: { follower_count?: number; likes_count?: number; video_count?: number } }>(
      "GET",
      "/v2/user/info/?fields=follower_count,likes_count,video_count",
      token,
    );
    return { posts, account: { followers: info.user.follower_count, raw: info.user as Record<string, unknown> } };
  }

  // --- HTTP ----------------------------------------------------------------------------------

  private async token(params: Record<string, string>): Promise<TokenSet> {
    const res = await requestJson<{
      access_token?: string;
      expires_in?: number;
      refresh_token?: string;
      refresh_expires_in?: number;
      scope?: string;
      error?: string;
      error_description?: string;
    }>(
      this.fetchFn,
      `${API}/v2/oauth/token/`,
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: form({ client_key: this.config.clientKey, client_secret: this.config.clientSecret, ...params }),
      },
      tiktokError,
    );
    if (!res.access_token) throw new ConnectorError("auth_expired", `TikTok: ${res.error_description ?? res.error ?? "token refused"}`);
    return {
      accessToken: res.access_token,
      refreshToken: res.refresh_token ?? null,
      expiresAt: secondsFromNow(res.expires_in),
      refreshExpiresAt: secondsFromNow(res.refresh_expires_in),
      scopes: res.scope?.split(",") ?? [],
    };
  }

  private async api<T>(method: "GET" | "POST", path: string, token: string, body?: unknown): Promise<T> {
    const res = await requestJson<{ data: T; error?: { code: string; message?: string } }>(
      this.fetchFn,
      `${API}${path}`,
      {
        method,
        headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json; charset=UTF-8" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      },
      tiktokError,
    );
    if (res.error && res.error.code !== "ok") throw tiktokError(200, res);
    return res.data;
  }

  private async download(url: string): Promise<Uint8Array> {
    const res = await this.fetchFn(url).catch((e: unknown) => {
      throw new ConnectorError("temporary", `media download failed: ${e instanceof Error ? e.message : String(e)}`);
    });
    if (!res.ok) throw new ConnectorError("temporary", `media download failed: HTTP ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  }

  private async upload(url: string, chunk: Uint8Array, start: number, total: number, mimeType: string) {
    const res = await this.fetchFn(url, {
      method: "PUT",
      headers: {
        "content-type": mimeType || "video/mp4",
        "content-length": String(chunk.byteLength),
        "content-range": `bytes ${start}-${start + chunk.byteLength - 1}/${total}`,
      },
      body: chunk as unknown as BodyInit,
    });
    if (!res.ok) throw new ConnectorError(res.status >= 500 ? "temporary" : "invalid_content", `TikTok upload failed: HTTP ${res.status}`);
  }
}

/** TikTok error codes → connector errors (https://developers.tiktok.com/doc/tiktok-api-v2-error-handling). */
export function tiktokError(status: number, body: unknown): ConnectorError {
  const err = (body as { error?: { code?: string; message?: string } | string; error_description?: string })?.error;
  const code = typeof err === "string" ? err : err?.code;
  const message = `TikTok: ${(typeof err === "object" && err?.message) || (body as { error_description?: string })?.error_description || code || `HTTP ${status}`}`;
  const opts = { status, details: body };
  if (code && ["access_token_invalid", "scope_not_authorized", "invalid_grant", "token_not_authorized_for_specified_ids"].includes(code)) {
    return new ConnectorError("auth_expired", message, opts);
  }
  if (status === 401) return new ConnectorError("auth_expired", message, opts);
  if (code === "rate_limit_exceeded" || status === 429) return new ConnectorError("rate_limited", message, opts);
  if (code?.startsWith("spam_risk")) return new ConnectorError("rate_limited", message, opts);
  if (code === "internal_error" || status >= 500) return new ConnectorError("temporary", message, opts);
  if (code && ["invalid_params", "privacy_level_option_mismatch", "url_ownership_unverified", "file_format_check_failed", "duration_check_failed", "frame_rate_check_failed", "picture_size_check_failed", "unaudited_client_can_only_post_to_private_accounts"].includes(code)) {
    return new ConnectorError("invalid_content", message, opts);
  }
  return new ConnectorError("permanent", message, opts);
}
