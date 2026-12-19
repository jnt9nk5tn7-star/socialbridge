import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createTicket, listTickets } from "@/lib/control/ticket-store";
import { getInstance } from "@/lib/control/instances";
import { TICKET_PRIORITIES, TICKET_STATUSES, TICKET_TYPES } from "@/lib/control/types";
import { getDb } from "@/lib/db/postgres";
import { body, listParam, notFound, ok, query, route } from "@/lib/http";

const listSchema = z.object({
  status: listParam(TICKET_STATUSES).default(["new", "in_progress", "waiting_on_client"]),
  instance_id: z.uuid().optional(),
  assignee_id: z.uuid().optional(),
  priority: z.enum(TICKET_PRIORITIES).optional(),
});

export const GET = route(async (req) => {
  await requireAdmin(req, "viewer");
  const q = query(req, listSchema);
  return ok({
    tickets: await listTickets(getDb(), {
      status: q.status,
      instanceId: q.instance_id,
      assigneeId: q.assignee_id,
      priority: q.priority,
    }),
  });
});

const createSchema = z.object({
  instance_id: z.uuid(),
  type: z.enum(TICKET_TYPES).default("bug"),
  priority: z.enum(TICKET_PRIORITIES).default("normal"),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
});

/** A ticket an admin records on a client's behalf (e.g. from a phone call). */
export const POST = route(async (req) => {
  const admin = await requireAdmin(req, "support");
  const input = await body(req, createSchema);
  const db = getDb();
  if (!(await getInstance(db, input.instance_id))) throw notFound("Instance");
  const ticket = await createTicket(db, admin, {
    instanceId: input.instance_id,
    type: input.type,
    priority: input.priority,
    title: input.title,
    body: input.body,
    reporter: { name: admin.email },
  });
  return ok({ ticket }, 201);
});
