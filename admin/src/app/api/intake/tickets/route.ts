import { z } from "zod";
import { requireInstance } from "@/lib/auth";
import { publicTicket } from "@/lib/control/intake";
import { createTicket, listTickets } from "@/lib/control/ticket-store";
import { TICKET_TYPES } from "@/lib/control/types";
import { getDb } from "@/lib/db/postgres";
import { body, ok, query, route } from "@/lib/http";

const createSchema = z.object({
  instance_id: z.uuid().optional(),
  workspace_id: z.uuid().optional(),
  type: z.enum(TICKET_TYPES).default("bug"),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
  reporter: z.object({
    user_id: z.uuid(),
    email: z.email().optional(),
    name: z.string().max(200).optional(),
  }),
  context: z
    .object({
      url: z.string().max(2000).optional(),
      app_version: z.string().max(50).optional(),
      user_agent: z.string().max(500).optional(),
      screenshot_path: z.string().max(500).optional(),
    })
    .catchall(z.unknown())
    .default({}),
});

/** "Nahlásit problém" from the Social Bridge app. */
export const POST = route(async (req) => {
  const input = await body(req, createSchema);
  const instance = await requireInstance(req, input);
  const ticket = await createTicket(getDb(), { kind: "instance", id: instance.id }, {
    instanceId: instance.id,
    type: input.type,
    title: input.title,
    body: input.body,
    reporter: { userId: input.reporter.user_id, email: input.reporter.email, name: input.reporter.name },
    context: input.context,
  });
  return ok({ ticket: publicTicket(ticket) }, 201);
});

const listSchema = z.object({ instance_id: z.uuid().optional(),
  workspace_id: z.uuid().optional(), reporter_user_id: z.uuid().optional() });

/** The instance's tickets, for the client's "Moje hlášení" list. */
export const GET = route(async (req) => {
  const q = query(req, listSchema);
  const instance = await requireInstance(req, q);
  const tickets = await listTickets(getDb(), {
    instanceId: instance.id,
    reporterUserId: q.reporter_user_id,
    status: ["new", "in_progress", "waiting_on_client", "resolved", "closed"],
  });
  return ok({ tickets: tickets.map(publicTicket) });
});
