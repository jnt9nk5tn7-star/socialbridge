import type { HealthProbe } from "../ports";

export function httpHealthProbe(fetchImpl: typeof fetch = fetch, timeoutMs = 10_000): HealthProbe {
  return {
    async check(url) {
      const started = Date.now();
      try {
        const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
        const latencyMs = Date.now() - started;
        let version: string | null = null;
        try {
          const body = (await res.json()) as { version?: unknown };
          version = typeof body.version === "string" ? body.version : null;
        } catch {
          // a non-JSON answer still says the app is up
        }
        return { ok: res.ok, latencyMs, version, error: res.ok ? null : `HTTP ${res.status}` };
      } catch (error) {
        return {
          ok: false,
          latencyMs: Date.now() - started,
          version: null,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
  };
}
