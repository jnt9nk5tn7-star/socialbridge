import type { NextRequest } from "next/server";
import { ConnectorError } from "@/lib/connectors/errors";
import { isNetwork, startConnection } from "@/lib/connectors/oauth";
import { createServiceClient } from "@/lib/supabase/service";
import { currentUser, jsonError, safeRedirect } from "../../../_lib";

/**
 * GET /api/connections/:network/start?workspace=<id>&redirect=/nastaveni/site
 * Sends an owner or admin of the workspace to the network's sign-in.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/connections/[network]/start">) {
  const { network } = await ctx.params;
  if (!isNetwork(network)) return jsonError(404, "Neznámá síť.");
  const workspaceId = request.nextUrl.searchParams.get("workspace");
  if (!workspaceId) return jsonError(400, "Chybí workspace.");

  const session = await currentUser();
  if (!session) return jsonError(401, "Přihlas se.");
  const { data: allowed } = await session.supabase.rpc("has_workspace_role", {
    target_workspace: workspaceId,
    roles: ["owner", "admin"],
  });
  if (!allowed) return jsonError(403, "Profily připojuje vlastník nebo správce prostoru.");

  try {
    const url = await startConnection(createServiceClient(), {
      workspaceId,
      network,
      userId: session.user.id,
      redirectTo: safeRedirect(request.nextUrl.searchParams.get("redirect")),
    });
    return Response.redirect(url, 302);
  } catch (e) {
    if (e instanceof ConnectorError && e.code === "not_configured") return jsonError(503, e.message);
    throw e;
  }
}
