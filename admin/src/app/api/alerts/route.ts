import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { listAlerts } from "@/lib/control/alert-store";
import { getDb } from "@/lib/db/postgres";
import { listParam, ok, query, route } from "@/lib/http";

const schema = z.object({
  status: listParam(["open", "acknowledged", "resolved"] as const).default(["open", "acknowledged"]),
  instance_id: z.uuid().optional(),
});

export const GET = route(async (req) => {
  await requireAdmin(req, "viewer");
  const q = query(req, schema);
  return ok({ alerts: await listAlerts(getDb(), { status: q.status, instanceId: q.instance_id }) });
});
