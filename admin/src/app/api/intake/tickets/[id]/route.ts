import { z } from "zod";
import { requireInstance } from "@/lib/auth";
import { publicTicket } from "@/lib/control/intake";
import { getTicket, listMessages } from "@/lib/control/ticket-store";
import { getDb } from "@/lib/db/postgres";
import { idParam, notFound, ok, query, route } from "@/lib/http";

const schema = z.object({ instance_id: z.uuid().optional(), workspace_id: z.uuid().optional() });

/** One ticket with its public messages (internal notes are left out). */
export const GET = route<{ id: string }>(async (req, { params }) => {
  const id = await idParam(params);
  const instance = await requireInstance(req, query(req, schema));
  const db = getDb();
  const ticket = await getTicket(db, id);
  if (!ticket || ticket.instance_id !== instance.id) throw notFound("Ticket");
  const messages = (await listMessages(db, id, false)).map((m) => ({
    id: m.id,
    author_type: m.author_type,
    author_name: m.author_name,
    body: m.body,
    attachments: m.attachments,
    created_at: m.created_at,
  }));
  return ok({ ticket: publicTicket(ticket), messages });
});
