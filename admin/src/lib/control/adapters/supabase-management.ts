import type { SupabaseManagement, SupabaseProjectStatus } from "../ports";

const API = "https://api.supabase.com";

export class ManagementApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ManagementApiError";
  }
}

/** Supabase Management API (https://api.supabase.com/v1), authenticated with an access token. */
export function supabaseManagement(opts: {
  token: string;
  organizationSlug: string;
  fetch?: typeof fetch;
}): SupabaseManagement {
  const doFetch = opts.fetch ?? fetch;

  async function call<T>(method: string, path: string, body?: unknown, okStatuses: number[] = []): Promise<T> {
    const res = await doFetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${opts.token}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok && !okStatuses.includes(res.status)) {
      const text = await res.text().catch(() => "");
      throw new ManagementApiError(res.status, `Supabase API ${method} ${path}: ${res.status} ${text.slice(0, 500)}`);
    }
    if (res.status === 204 || !res.ok) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  return {
    async findProjectByName(name) {
      const projects = await call<{ ref?: string; id?: string; name: string; organization_slug?: string }[]>(
        "GET",
        "/v1/projects",
      );
      const p = projects.find(
        (x) => x.name === name && (!x.organization_slug || x.organization_slug === opts.organizationSlug),
      );
      return p ? { ref: (p.ref ?? p.id)! } : null;
    },

    async createProject({ name, dbPass, region }) {
      const p = await call<{ ref?: string; id?: string }>("POST", "/v1/projects", {
        name,
        organization_slug: opts.organizationSlug,
        db_pass: dbPass,
        region_selection: { type: "specific", code: region },
      });
      return { ref: (p.ref ?? p.id)! };
    },

    async getProjectStatus(ref) {
      const p = await call<{ status: SupabaseProjectStatus }>("GET", `/v1/projects/${ref}`);
      return p.status;
    },

    async deleteProject(ref) {
      await call("DELETE", `/v1/projects/${ref}`, undefined, [404]);
    },

    async listAppliedMigrations(ref) {
      const rows = await call<{ version: string; name?: string }[]>("GET", `/v1/projects/${ref}/database/migrations`);
      return rows.flatMap((r) => [r.version, ...(r.name ? [r.name, `${r.version}_${r.name}`] : [])]);
    },

    async applyMigration(ref, name, query) {
      await call("POST", `/v1/projects/${ref}/database/migrations`, { name, query });
    },

    async getApiKeys(ref) {
      const keys = await call<{ name: string; type?: string | null; api_key?: string | null }[]>(
        "GET",
        `/v1/projects/${ref}/api-keys?reveal=true`,
      );
      const pick = (legacyName: string, type: string) =>
        keys.find((k) => k.name === legacyName && k.api_key)?.api_key ??
        keys.find((k) => k.type === type && k.api_key)?.api_key;
      const anon = pick("anon", "publishable");
      const serviceRole = pick("service_role", "secret");
      if (!anon || !serviceRole) throw new Error(`Projekt ${ref} nevrátil API klíče.`);
      return { anon, serviceRole };
    },

    async runQuery<T>(ref: string, query: string, parameters: readonly unknown[] = []) {
      const rows = await call<T[] | undefined>("POST", `/v1/projects/${ref}/database/query`, {
        query,
        ...(parameters.length ? { parameters } : {}),
      });
      return rows ?? [];
    },
  };
}
