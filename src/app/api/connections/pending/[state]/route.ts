import { z } from "zod";
import { ConnectorError } from "@/lib/connectors/errors";
import { confirmCandidates, pendingCandidates } from "@/lib/connectors/oauth";
import { createServiceClient } from "@/lib/supabase/service";
import { currentUser, jsonError } from "../../../_lib";

/** GET: the business profiles offered after sign-in, to pick from. */
export async function GET(_request: Request, ctx: RouteContext<"/api/connections/pending/[state]">) {
  const { state } = await ctx.params;
  const session = await currentUser();
  if (!session) return jsonError(401, "Přihlas se.");
  try {
    return Response.json(await pendingCandidates(createServiceClient(), state, session.user.id));
  } catch (e) {
    if (e instanceof ConnectorError) return jsonError(410, e.message);
    throw e;
  }
}

const Body = z.object({ profiles: z.array(z.string().min(1)).min(1) });

/** POST { profiles: ["instagram:1784…", "facebook:1029…"] }: connects the picked profiles. */
export async function POST(request: Request, ctx: RouteContext<"/api/connections/pending/[state]">) {
  const { state } = await ctx.params;
  const session = await currentUser();
  if (!session) return jsonError(401, "Přihlas se.");
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return jsonError(400, "Vyber aspoň jeden profil.");
  try {
    const ids = await confirmCandidates(createServiceClient(), state, session.user.id, body.data.profiles);
    return Response.json({ connected: ids });
  } catch (e) {
    if (e instanceof ConnectorError) return jsonError(e.code === "invalid_content" ? 400 : 410, e.message);
    throw e;
  }
}
