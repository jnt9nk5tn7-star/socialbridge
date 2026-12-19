import { describe, expect, it } from "vitest";
import { ConnectorError } from "./errors";
import { MetaConnector, metaError } from "./meta";
import { connectorFor, connectorPlan } from "./registry";
import { TikTokConnector } from "./tiktok";
import type { FetchLike, PublishRequest } from "./types";

type Call = { method: string; url: URL; body: string | null; headers: Record<string, string> };

/** A fake API: routes are "METHOD path" → JSON body (or a function of the call). */
function fakeApi(routes: Record<string, unknown | ((c: Call) => unknown)>) {
  const calls: Call[] = [];
  const fetchFn: FetchLike = async (input, init) => {
    const url = new URL(input);
    const body = init?.body == null ? null : init.body instanceof URLSearchParams ? init.body.toString() : typeof init.body === "string" ? init.body : "<binary>";
    const call: Call = { method: init?.method ?? "GET", url, body, headers: (init?.headers ?? {}) as Record<string, string> };
    calls.push(call);
    const key = `${call.method} ${url.pathname}`;
    const route = routes[key];
    if (route === undefined) return new Response(JSON.stringify({ error: { message: `no route ${key}` } }), { status: 404 });
    const value = typeof route === "function" ? (route as (c: Call) => unknown)(call) : route;
    if (value instanceof Response) return value;
    return new Response(JSON.stringify(value), { status: 200 });
  };
  return { fetchFn, calls };
}

const account = { id: "acc", network: "instagram" as const, kind: "instagram_business" as const, externalId: "1784", name: "Sever", sandbox: true };

function request(over: Partial<PublishRequest> = {}): PublishRequest {
  return {
    account,
    tokens: { accessToken: "page-token" },
    format: "photo",
    caption: "Noc pod hvězdami",
    settings: {},
    media: [{ kind: "image", url: "https://storage.test/a.jpg", mimeType: "image/jpeg", altText: "Stan pod hvězdami" }],
    idempotencyKey: "pub-1",
    ...over,
  };
}

describe("Meta", () => {
  const config = { appId: "app", appSecret: "secret", graphVersion: "v26.0", sandbox: true };

  it("lists pages and their Instagram accounts as business profiles", async () => {
    const { fetchFn, calls } = fakeApi({
      "GET /v26.0/oauth/access_token": (c: Call) =>
        c.url.searchParams.get("grant_type") === "fb_exchange_token" ? { access_token: "long", expires_in: 5184000 } : { access_token: "short" },
      "GET /v26.0/me/accounts": {
        data: [
          { id: "page1", name: "Sever Outdoor", access_token: "pt1", instagram_business_account: { id: "ig1", username: "sever.outdoor" } },
          { id: "page2", name: "Sever Shop", access_token: "pt2" },
        ],
      },
    });
    const meta = new MetaConnector("instagram", { ...config, fetch: fetchFn });
    const profiles = await meta.connect({ code: "c", redirectUri: "https://app.test/cb", codeVerifier: "v" });
    expect(profiles.map((p) => [p.network, p.externalId, p.handle ?? null])).toEqual([
      ["facebook", "page1", null],
      ["instagram", "ig1", "@sever.outdoor"],
      ["facebook", "page2", null],
    ]);
    expect(profiles[1].tokens.accessToken).toBe("pt1");
    expect(calls[2].url.searchParams.get("access_token")).toBe("long");
  });

  it("publishes an Instagram photo: container, publish, permalink", async () => {
    const { fetchFn, calls } = fakeApi({
      "POST /v26.0/1784/media": { id: "container1" },
      "GET /v26.0/container1": { status_code: "FINISHED" },
      "POST /v26.0/1784/media_publish": { id: "media1" },
      "GET /v26.0/media1": { permalink: "https://instagram.com/p/x", timestamp: "2027-01-10T09:00:00+0000" },
    });
    const out = await new MetaConnector("instagram", { ...config, fetch: fetchFn }).publish(request());
    expect(out).toMatchObject({ status: "published", externalId: "media1", permalink: "https://instagram.com/p/x" });
    const create = new URLSearchParams(calls[0].body ?? "");
    expect(create.get("image_url")).toBe("https://storage.test/a.jpg");
    expect(create.get("alt_text")).toBe("Stan pod hvězdami");
  });

  it("returns processing while Instagram still works on a reel", async () => {
    const { fetchFn } = fakeApi({
      "POST /v26.0/1784/media": { id: "c2" },
      "GET /v26.0/c2": { status_code: "IN_PROGRESS" },
    });
    const out = await new MetaConnector("instagram", { ...config, fetch: fetchFn }).publish(
      request({ format: "reel", media: [{ kind: "video", url: "https://storage.test/r.mp4", mimeType: "video/mp4" }] }),
    );
    expect(out).toEqual({ status: "processing", externalId: "c2", checkAfterSeconds: 30 });
  });

  it("maps Graph errors", () => {
    expect(metaError(400, { error: { code: 190, message: "expired" } }).code).toBe("auth_expired");
    expect(metaError(400, { error: { code: 4 } }).code).toBe("rate_limited");
    expect(metaError(400, { error: { code: 100 } }).retryable).toBe(false);
    expect(metaError(500, {}).retryable).toBe(true);
  });

  it("an expired token surfaces as auth_expired", async () => {
    const { fetchFn } = fakeApi({
      "POST /v26.0/1784/media": new Response(JSON.stringify({ error: { code: 190, message: "Session has expired" } }), { status: 400 }),
    });
    await expect(new MetaConnector("instagram", { ...config, fetch: fetchFn }).publish(request())).rejects.toMatchObject({
      code: "auth_expired",
    });
  });
});

describe("TikTok", () => {
  const ok = (data: unknown) => ({ data, error: { code: "ok", message: "" } });

  it("uploads a video privately in sandbox and follows its status", async () => {
    const video = new Uint8Array(1024);
    const { fetchFn, calls } = fakeApi({
      "GET /a.mp4": () => new Response(video),
      "POST /v2/post/publish/creator_info/query/": ok({ privacy_level_options: ["SELF_ONLY", "PUBLIC_TO_EVERYONE"] }),
      "POST /v2/post/publish/video/init/": ok({ publish_id: "pid1", upload_url: "https://upload.test/u" }),
      "PUT /u": {},
      "POST /v2/post/publish/status/fetch/": ok({ status: "PUBLISH_COMPLETE", publicaly_available_post_id: [] }),
    });
    const tt = new TikTokConnector({ clientKey: "k", clientSecret: "s", sandbox: true, fetch: fetchFn });
    const req = request({
      account: { ...account, network: "tiktok" as never, kind: "tiktok_account" },
      format: "video",
      media: [{ kind: "video", url: "https://storage.test/a.mp4", mimeType: "video/mp4" }],
    });
    expect(await tt.publish(req)).toEqual({ status: "processing", externalId: "pid1", checkAfterSeconds: 30 });
    const init = JSON.parse(calls.find((c) => c.url.pathname.endsWith("video/init/"))!.body!);
    expect(init.post_info.privacy_level).toBe("SELF_ONLY");
    expect(init.source_info).toEqual({ source: "FILE_UPLOAD", video_size: 1024, chunk_size: 1024, total_chunk_count: 1 });
    expect(calls.find((c) => c.method === "PUT")!.headers["content-range"]).toBe("bytes 0-1023/1024");

    const done = await tt.checkPublish(req, "pid1");
    expect(done).toMatchObject({ status: "published", externalId: "pid1" });
  });

  it("refuses a privacy level the account does not allow", async () => {
    const { fetchFn } = fakeApi({
      "POST /v2/post/publish/creator_info/query/": ok({ privacy_level_options: ["SELF_ONLY"] }),
    });
    const tt = new TikTokConnector({ clientKey: "k", clientSecret: "s", sandbox: false, fetch: fetchFn });
    await expect(
      tt.publish(request({ format: "video", settings: { privacy_level: "PUBLIC_TO_EVERYONE" }, media: [{ kind: "video", url: "https://x.test/v.mp4", mimeType: "video/mp4" }] })),
    ).rejects.toMatchObject({ code: "invalid_content" });
  });

  it("reports an invalid token as auth_expired", async () => {
    const { fetchFn } = fakeApi({
      "POST /v2/post/publish/status/fetch/": new Response(
        JSON.stringify({ data: {}, error: { code: "access_token_invalid", message: "invalid" } }),
        { status: 401 },
      ),
    });
    const tt = new TikTokConnector({ clientKey: "k", clientSecret: "s", sandbox: true, fetch: fetchFn });
    const err = await tt.checkPublish(request(), "pid").catch((e) => e);
    expect(err).toBeInstanceOf(ConnectorError);
    expect(err.code).toBe("auth_expired");
  });
});

describe("registry", () => {
  it("sandbox without keys uses mocks everywhere", () => {
    for (const n of ["instagram", "facebook", "linkedin", "tiktok"] as const) {
      expect(connectorPlan(n, { SOCIAL_CONNECTORS_MODE: "sandbox" }).kind).toBe("mock");
    }
  });

  it("sandbox with keys uses the test apps, LinkedIn stays mock", () => {
    const env = { SOCIAL_CONNECTORS_MODE: "sandbox", META_APP_ID: "a", META_APP_SECRET: "b", TIKTOK_CLIENT_KEY: "c", TIKTOK_CLIENT_SECRET: "d" };
    expect(connectorPlan("instagram", env)).toMatchObject({ kind: "live", sandbox: true });
    expect(connectorPlan("tiktok", env)).toMatchObject({ kind: "live", sandbox: true });
    expect(connectorPlan("linkedin", env).kind).toBe("mock");
    expect(connectorFor("facebook", { env })).toBeInstanceOf(MetaConnector);
  });

  it("a per-network override wins", () => {
    const env = { SOCIAL_CONNECTORS_MODE: "live", SOCIAL_CONNECTOR_TIKTOK: "mock" };
    expect(connectorPlan("tiktok", env).kind).toBe("mock");
    expect(() => connectorFor("instagram", { env })).toThrow(/META_APP_ID/);
  });
});
