import { requireAdmin } from "@/lib/auth";
import { acknowledgeAlert, getAlert } from "@/lib/control/alert-store";
import { getDb } from "@/lib/db/postgres";
import { HttpError, idParam, notFound, ok, route } from "@/lib/http";

export const POST = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "support");
  const id = await idParam(params);
  const db = getDb();
  const alert = await acknowledgeAlert(db, admin, id);
  if (!alert) {
    if (!(await getAlert(db, id))) throw notFound("Upozornění");
    throw new HttpError(409, "conflict", "Upozornění není otevřené.");
  }
  return ok({ alert });
});
