import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getTicket, listMessages, updateTicket } from "@/lib/control/ticket-store";
import { TICKET_PRIORITIES, TICKET_STATUSES, TICKET_TYPES } from "@/lib/control/types";
import { getDb } from "@/lib/db/postgres";
import { one } from "@/lib/db/types";
import { body, HttpError, idParam, notFound, ok, route } from "@/lib/http";

export const GET = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin(req, "viewer");
  const id = await idParam(params);
  const db = getDb();
  const ticket = await getTicket(db, id);
  if (!ticket) throw notFound("Ticket");
  const [messages, instance] = await Promise.all([
    listMessages(db, id, true),
    one(db, "select id::text as id, slug, name, status from control.instances where id = $1::uuid", [ticket.instance_id]),
  ]);
  return ok({ ticket, instance, messages });
});

const patchSchema = z
  .object({
    status: z.enum(TICKET_STATUSES),
    priority: z.enum(TICKET_PRIORITIES),
    type: z.enum(TICKET_TYPES),
    assignee_id: z.uuid().nullable(),
    github_issue_url: z.url().regex(/^https:\/\/github\.com\//, "odkaz na GitHub").nullable(),
    alert_id: z.uuid().nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nic ke změně.");

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "support");
  const id = await idParam(params);
  const p = await body(req, patchSchema);
  const db = getDb();
  if (p.assignee_id) {
    const assignee = await one(db, "select 1 from control.admin_users where user_id = $1::uuid and role <> 'viewer'", [
      p.assignee_id,
    ]);
    if (!assignee) throw new HttpError(422, "invalid_input", "Řešitel musí být admin s rolí owner nebo support.");
  }
  if (!(await getTicket(db, id))) throw notFound("Ticket");
  const ticket = await updateTicket(db, admin, id, {
    status: p.status,
    priority: p.priority,
    type: p.type,
    assigneeId: p.assignee_id,
    githubIssueUrl: p.github_issue_url,
    alertId: p.alert_id,
  });
  return ok({ ticket });
});
