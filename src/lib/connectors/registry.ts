import { NETWORKS, type Network } from "@/lib/domain";
import { ConnectorError } from "./errors";
import { MetaConnector } from "./meta";
import { MockConnector } from "./mock";
import { TikTokConnector } from "./tiktok";
import type { Connector, ConnectorKind, FetchLike } from "./types";

export type ConnectorsMode = "sandbox" | "live";

type Env = Record<string, string | undefined>;

export type ConnectorPlan = { network: Network; kind: ConnectorKind; sandbox: boolean; reason: string };

/**
 * Which connector each network uses.
 *
 * SOCIAL_CONNECTORS_MODE=sandbox (default):
 *   Instagram, Facebook → the Meta app in development mode when META_APP_ID is set, else mock
 *   TikTok             → the TikTok sandbox app when TIKTOK_CLIENT_KEY is set, else mock
 *   LinkedIn           → mock (until the Community Management API is approved)
 * SOCIAL_CONNECTORS_MODE=live: the real apps; a network without keys or approval is unavailable.
 * SOCIAL_CONNECTOR_<NETWORK>=mock|live overrides one network, e.g. SOCIAL_CONNECTOR_TIKTOK=mock.
 */
export function connectorPlan(network: Network, env: Env = process.env): ConnectorPlan {
  const mode: ConnectorsMode = env.SOCIAL_CONNECTORS_MODE === "live" ? "live" : "sandbox";
  const sandbox = mode === "sandbox";
  const override = env[`SOCIAL_CONNECTOR_${network.toUpperCase()}`];
  const hasKeys = network === "tiktok" ? Boolean(env.TIKTOK_CLIENT_KEY) : network === "linkedin" ? false : Boolean(env.META_APP_ID);

  if (override === "mock") return { network, kind: "mock", sandbox: true, reason: `SOCIAL_CONNECTOR_${network.toUpperCase()}=mock` };
  if (override === "live" || mode === "live") return { network, kind: "live", sandbox, reason: override ? "override" : "live mode" };
  if (network === "linkedin") return { network, kind: "mock", sandbox: true, reason: "LinkedIn API not approved yet" };
  return hasKeys
    ? { network, kind: "live", sandbox: true, reason: "test app" }
    : { network, kind: "mock", sandbox: true, reason: "no app keys" };
}

export function connectorFor(
  network: Network,
  opts: { env?: Env; kind?: ConnectorKind; fetch?: FetchLike } = {},
): Connector {
  const env = opts.env ?? process.env;
  const plan = connectorPlan(network, env);
  const kind = opts.kind ?? plan.kind;
  const appUrl = env.NEXT_PUBLIC_APP_URL ?? env.APP_URL ?? "http://localhost:3000";

  if (kind === "mock") return new MockConnector(network, appUrl);

  switch (network) {
    case "instagram":
    case "facebook": {
      if (!env.META_APP_ID || !env.META_APP_SECRET) throw new ConnectorError("not_configured", "Chybí META_APP_ID a META_APP_SECRET.");
      return new MetaConnector(network, {
        appId: env.META_APP_ID,
        appSecret: env.META_APP_SECRET,
        graphVersion: env.META_GRAPH_VERSION ?? "v26.0",
        sandbox: plan.sandbox,
        fetch: opts.fetch,
      });
    }
    case "tiktok": {
      if (!env.TIKTOK_CLIENT_KEY || !env.TIKTOK_CLIENT_SECRET) {
        throw new ConnectorError("not_configured", "Chybí TIKTOK_CLIENT_KEY a TIKTOK_CLIENT_SECRET.");
      }
      return new TikTokConnector({
        clientKey: env.TIKTOK_CLIENT_KEY,
        clientSecret: env.TIKTOK_CLIENT_SECRET,
        sandbox: plan.sandbox || env.TIKTOK_AUDITED !== "true",
        fetch: opts.fetch,
      });
    }
    case "linkedin":
      throw new ConnectorError("not_configured", "LinkedIn zatím běží jen přes mock konektor (čeká se na schválení Community Management API).");
  }
}

export function connectorsOverview(env: Env = process.env): ConnectorPlan[] {
  return NETWORKS.map((n) => connectorPlan(n, env));
}
