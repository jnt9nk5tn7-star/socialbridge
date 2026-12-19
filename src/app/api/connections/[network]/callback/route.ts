import type { NextRequest } from "next/server";
import { asConnectorError } from "@/lib/connectors/errors";
import { appUrl, finishConnection, isNetwork } from "@/lib/connectors/oauth";
import { createServiceClient } from "@/lib/supabase/service";
import { safeRedirect } from "../../../_lib";

/**
 * GET /api/connections/:network/callback?code=…&state=…
 * The network sends the user back here. One offered profile is connected right away; with more,
 * the user is sent back with ?connect=<state> to pick (GET/POST /api/connections/pending/<state>).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/connections/[network]/callback">) {
  const { network } = await ctx.params;
  const params = request.nextUrl.searchParams;
  const state = params.get("state");
  const code = params.get("code");
  const back = (path: string, query: Record<string, string>) => {
    const url = new URL(safeRedirect(path), appUrl());
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
    return Response.redirect(url, 302);
  };

  if (!isNetwork(network) || !state) return back("/nastaveni", { connect_error: "invalid_request" });
  if (!code) return back("/nastaveni", { connect_error: params.get("error") ?? "denied", network });

  try {
    const result = await finishConnection(createServiceClient(), { state, code });
    return back(result.redirectTo, result.pendingState ? { connect: result.pendingState, network } : { connected: String(result.connected), network });
  } catch (e) {
    const err = asConnectorError(e);
    console.error(JSON.stringify({ event: "connect_failed", network, code: err.code, error: err.message }));
    return back("/nastaveni", { connect_error: err.code, network });
  }
}
