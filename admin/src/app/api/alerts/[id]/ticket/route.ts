import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getAlert, ticketFromAlert } from "@/lib/control/alert-store";
import { getDb } from "@/lib/db/postgres";
import { body, idParam, notFound, ok, route } from "@/lib/http";

const schema = z.object({ title: z.string().trim().min(1).max(200).optional() });

/** Opens a ticket for an alert (or returns the one already linked). */
export const POST = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "support");
  const id = await idParam(params);
  const input = await body(req, schema);
  const db = getDb();
  const alert = await getAlert(db, id);
  if (!alert) throw notFound("Upozornění");
  return ok({ ticket: await ticketFromAlert(db, admin, alert, input.title) }, 201);
});
