import { requireAdmin } from "@/lib/auth";
import { getJob } from "@/lib/control/instances";
import { getDb } from "@/lib/db/postgres";
import { idParam, notFound, ok, route } from "@/lib/http";

export const GET = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin(req, "viewer");
  const job = await getJob(getDb(), await idParam(params));
  if (!job) throw notFound("Úloha");
  return ok({ job });
});
