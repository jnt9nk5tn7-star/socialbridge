import { ConnectorError } from "./errors";
import type { FetchLike } from "./types";

/** Calls a JSON API; maps a failed answer with mapError, network failures to "temporary". */
export async function requestJson<T>(
  fetchFn: FetchLike,
  url: string,
  init: RequestInit,
  mapError: (status: number, body: unknown) => ConnectorError,
): Promise<T> {
  let res: Response;
  try {
    res = await fetchFn(url, init);
  } catch (e) {
    throw new ConnectorError("temporary", `request failed: ${e instanceof Error ? e.message : String(e)}`);
  }
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { text };
    }
  }
  if (!res.ok) throw mapError(res.status, body);
  return body as T;
}

export function form(params: Record<string, string | number | boolean | undefined | null>): URLSearchParams {
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) out.set(k, String(v));
  return out;
}

export function secondsFromNow(seconds: number | undefined | null): Date | null {
  return seconds ? new Date(Date.now() + seconds * 1000) : null;
}
