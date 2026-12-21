import { describe, expect, it } from "vitest";
import { supabaseManagement } from "./supabase-management";

function recorder(responses: Record<string, { status?: number; body?: unknown }>) {
  const calls: { method: string; url: string; body: unknown; auth: string | null }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const method = init.method ?? "GET";
    calls.push({
      method,
      url,
      body: init.body ? JSON.parse(String(init.body)) : undefined,
      auth: new Headers(init.headers).get("authorization"),
    });
    const r = responses[`${method} ${new URL(url).pathname}`] ?? { status: 404 };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status ?? 200 });
  }) as typeof fetch;
  return { calls, fetchImpl };
}

describe("supabase management adapter", () => {
  it("creates a project in the configured organization and region", async () => {
    const { calls, fetchImpl } = recorder({ "POST /v1/projects": { status: 201, body: { ref: "abcdefghijklmnopqrst" } } });
    const api = supabaseManagement({ token: "sbp_x", organizationSlug: "spacek", fetch: fetchImpl });
    expect(await api.createProject({ name: "socialbridge-a", dbPass: "pw", region: "eu-central-1" })).toEqual({
      ref: "abcdefghijklmnopqrst",
    });
    expect(calls[0]).toEqual({
      method: "POST",
      url: "https://api.supabase.com/v1/projects",
      auth: "Bearer sbp_x",
      body: {
        name: "socialbridge-a",
        organization_slug: "spacek",
        db_pass: "pw",
        region_selection: { type: "specific", code: "eu-central-1" },
      },
    });
  });

  it("prefers the legacy anon and service_role keys and falls back to the new ones", async () => {
    const legacy = recorder({
      "GET /v1/projects/r/api-keys": {
        body: [
          { name: "anon", type: "legacy", api_key: "eyJanon" },
          { name: "service_role", type: "legacy", api_key: "eyJservice" },
          { name: "default", type: "publishable", api_key: "sb_publishable_x" },
        ],
      },
    });
    expect(await supabaseManagement({ token: "t", organizationSlug: "o", fetch: legacy.fetchImpl }).getApiKeys("r")).toEqual({
      anon: "eyJanon",
      serviceRole: "eyJservice",
    });
    expect(legacy.calls[0].url).toContain("reveal=true");

    const modern = recorder({
      "GET /v1/projects/r/api-keys": {
        body: [
          { name: "default", type: "publishable", api_key: "sb_publishable_x" },
          { name: "default", type: "secret", api_key: "sb_secret_y" },
        ],
      },
    });
    expect(await supabaseManagement({ token: "t", organizationSlug: "o", fetch: modern.fetchImpl }).getApiKeys("r")).toEqual({
      anon: "sb_publishable_x",
      serviceRole: "sb_secret_y",
    });
  });

  it("lists applied migrations by version and by name", async () => {
    const { fetchImpl } = recorder({
      "GET /v1/projects/r/database/migrations": { body: [{ version: "20261219190512", name: "20261219180000_workspaces" }] },
    });
    const api = supabaseManagement({ token: "t", organizationSlug: "o", fetch: fetchImpl });
    expect(await api.listAppliedMigrations("r")).toContain("20261219180000_workspaces");
  });

  it("treats deleting a missing project as done and surfaces other errors", async () => {
    const { fetchImpl } = recorder({ "DELETE /v1/projects/gone": { status: 404 }, "GET /v1/projects/x": { status: 500, body: { message: "boom" } } });
    const api = supabaseManagement({ token: "t", organizationSlug: "o", fetch: fetchImpl });
    await expect(api.deleteProject("gone")).resolves.toBeUndefined();
    await expect(api.getProjectStatus("x")).rejects.toThrow(/500/);
  });
});
