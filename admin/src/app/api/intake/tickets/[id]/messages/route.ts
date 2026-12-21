import { z } from "zod";
import { requireInstance } from "@/lib/auth";
import { publicTicket } from "@/lib/control/intake";
import { addMessage, getTicket } from "@/lib/control/ticket-store";
import { getDb } from "@/lib/db/postgres";
import { body, idParam, notFound, ok, route } from "@/lib/http";

const schema = z.object({
  instance_id: z.uuid().optional(),
  workspace_id: z.uuid().optional(),
  body: z.string().trim().min(1).max(20000),
  author: z.object({ user_id: z.uuid(), name: z.string().max(200).optional() }),
});

/** A client's reply. Reopens a resolved ticket; a closed one answers 409. */
export const POST = route<{ id: string }>(async (req, { params }) => {
  const id = await idParam(params);
  const input = await body(req, schema);
  const instance = await requireInstance(req, input);
  const db = getDb();
  const ticket = await getTicket(db, id);
  if (!ticket || ticket.instance_id !== instance.id) throw notFound("Ticket");
  const result = await addMessage(db, { kind: "instance", id: instance.id }, id, {
    body: input.body,
    authorId: input.author.user_id,
    authorName: input.author.name ?? null,
  });
  return ok({ ticket: publicTicket(result.ticket), message_id: result.message.id }, 201);
});
