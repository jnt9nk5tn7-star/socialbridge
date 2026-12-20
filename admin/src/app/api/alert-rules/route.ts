import { requireAdmin } from "@/lib/auth";
import { listRules } from "@/lib/control/alert-store";
import { getDb } from "@/lib/db/postgres";
import { ok, route } from "@/lib/http";

export const GET = route(async (req) => {
  await requireAdmin(req, "viewer");
  return ok({ rules: await listRules(getDb()) });
});
