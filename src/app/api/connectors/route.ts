import { connectorsOverview } from "@/lib/connectors/registry";
import { currentUser, jsonError } from "../_lib";

/** Which connector each network uses now (test app, mock or live), for the settings screen. */
export async function GET() {
  if (!(await currentUser())) return jsonError(401, "Přihlas se.");
  return Response.json({
    mode: process.env.SOCIAL_CONNECTORS_MODE === "live" ? "live" : "sandbox",
    networks: connectorsOverview(),
  });
}
