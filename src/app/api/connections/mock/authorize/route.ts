import type { NextRequest } from "next/server";
import { randomToken } from "@/lib/connectors/pkce";
import { appUrl, isNetwork } from "@/lib/connectors/oauth";
import { connectorPlan } from "@/lib/connectors/registry";
import { jsonError } from "../../../_lib";

/**
 * The mock connectors' "sign-in": agrees at once and sends the user back with a code, like a network
 * would. Only for networks that run on the mock connector (sandbox).
 */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const network = p.get("network") ?? "";
  const state = p.get("state");
  const redirectUri = p.get("redirect_uri");
  if (!isNetwork(network) || !state || !redirectUri) return jsonError(400, "Neplatný požadavek.");
  if (connectorPlan(network).kind !== "mock") return jsonError(404, "Tahle síť neběží přes mock konektor.");
  if (!redirectUri.startsWith(`${appUrl()}/api/connections/`)) return jsonError(400, "Neplatná adresa návratu.");

  const url = new URL(redirectUri);
  url.searchParams.set("code", `mock-${randomToken(12)}`);
  url.searchParams.set("state", state);
  return Response.redirect(url, 302);
}
