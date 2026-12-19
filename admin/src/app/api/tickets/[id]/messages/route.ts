import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { addMessage, getTicket } from "@/lib/control/ticket-store";
import { getDb } from "@/lib/db/postgres";
import { body, idParam, notFound, ok, route } from "@/lib/http";

const schema = z.object({
  body: z.string().trim().min(1).max(20000),
  internal: z.boolean().default(false),
});

/** A reply to the client, or with internal: true a note only admins see. */
export const POST = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "support");
  const id = await idParam(params);
  const input = await body(req, schema);
  const db = getDb();
  if (!(await getTicket(db, id))) throw notFound("Ticket");
  const result = await addMessage(db, admin, id, {
    body: input.body,
    internal: input.internal,
    authorName: admin.email,
  });
  return ok(result, 201);
});
