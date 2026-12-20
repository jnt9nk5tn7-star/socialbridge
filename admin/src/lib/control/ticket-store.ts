import { json, one, type Db } from "@/lib/db/types";
import { audit } from "./audit";
import { ConflictError } from "./instances";
import { canAdminTransition, statusAfterAdminReply, statusAfterClientMessage, statusTimestamps } from "./tickets";
import type { Actor, Ticket, TicketMessage, TicketPriority, TicketStatus, TicketType } from "./types";

const ticketColumns = (p = "") =>
  `${p}id::text as id, ${p}number, ${p}instance_id::text as instance_id, ${p}reporter_user_id::text as reporter_user_id,
   ${p}reporter_email, ${p}reporter_name, ${p}type, ${p}priority, ${p}status, ${p}assignee_id::text as assignee_id,
   ${p}title, ${p}context, ${p}alert_id::text as alert_id, ${p}github_issue_url, ${p}created_at, ${p}updated_at,
   ${p}first_response_at, ${p}resolved_at, ${p}closed_at`;
export const TICKET_COLUMNS = ticketColumns();

const MESSAGE_COLUMNS = `id::text as id, ticket_id::text as ticket_id, author_type, author_id::text as author_id, author_name,
  body, internal, attachments, created_at`;

export class InvalidTransitionError extends Error {}

export async function getTicket(db: Db, id: string): Promise<Ticket | null> {
  return one<Ticket>(db, `select ${TICKET_COLUMNS} from control.tickets where id = $1::uuid`, [id]);
}

export async function listTickets(
  db: Db,
  f: { status?: TicketStatus[]; instanceId?: string; assigneeId?: string; priority?: TicketPriority; reporterUserId?: string },
): Promise<(Ticket & { instance_name: string; instance_slug: string })[]> {
  return db.query(
    `select ${ticketColumns("t.")}, i.name as instance_name, i.slug as instance_slug
       from control.tickets t join control.instances i on i.id = t.instance_id
      where ($1::text[] is null or t.status::text = any($1::text[]))
        and ($2::uuid is null or t.instance_id = $2::uuid)
        and ($3::uuid is null or t.assignee_id = $3::uuid)
        and ($4::text is null or t.priority::text = $4)
        and ($5::uuid is null or t.reporter_user_id = $5::uuid)
      order by array_position(array['urgent','high','normal','low']::text[], t.priority::text), t.created_at desc
      limit 500`,
    [f.status?.length ? f.status : null, f.instanceId ?? null, f.assigneeId ?? null, f.priority ?? null, f.reporterUserId ?? null],
  );
}

export async function listMessages(db: Db, ticketId: string, includeInternal: boolean): Promise<TicketMessage[]> {
  return db.query<TicketMessage>(
    `select ${MESSAGE_COLUMNS} from control.ticket_messages
      where ticket_id = $1::uuid and ($2::boolean or not internal) order by created_at`,
    [ticketId, includeInternal],
  );
}

export interface NewTicket {
  instanceId: string;
  type: TicketType;
  title: string;
  body: string;
  priority?: TicketPriority;
  reporter?: { userId?: string | null; email?: string | null; name?: string | null };
  context?: Record<string, unknown>;
  alertId?: string | null;
}

export async function createTicket(db: Db, actor: Actor, input: NewTicket): Promise<Ticket> {
  return db.transaction(async (tx) => {
    const ticket = (await one<Ticket>(
      tx,
      `insert into control.tickets
         (instance_id, reporter_user_id, reporter_email, reporter_name, type, priority, title, context, alert_id)
       values ($1::uuid, $2::uuid, $3, $4, $5::control.ticket_type, $6::control.ticket_priority, $7, $8::jsonb, $9::uuid)
       returning ${TICKET_COLUMNS}`,
      [
        input.instanceId,
        input.reporter?.userId ?? null,
        input.reporter?.email ?? null,
        input.reporter?.name ?? null,
        input.type,
        input.priority ?? "normal",
        input.title,
        json(input.context ?? {}),
        input.alertId ?? null,
      ],
    ))!;
    await tx.query(
      `insert into control.ticket_messages (ticket_id, author_type, author_id, author_name, body)
       values ($1::uuid, $2::control.message_author, $3::uuid, $4, $5)`,
      [
        ticket.id,
        actor.kind === "admin" ? "admin" : actor.kind === "instance" ? "client" : "system",
        actor.kind === "admin" ? actor.id : (input.reporter?.userId ?? null),
        input.reporter?.name ?? null,
        input.body,
      ],
    );
    await audit(tx, actor, { action: "ticket.create", targetType: "ticket", targetId: ticket.id });
    return ticket;
  });
}

export interface TicketPatch {
  status?: TicketStatus;
  priority?: TicketPriority;
  type?: TicketType;
  assigneeId?: string | null;
  githubIssueUrl?: string | null;
  alertId?: string | null;
}

export async function updateTicket(db: Db, actor: Actor, id: string, patch: TicketPatch): Promise<Ticket> {
  return db.transaction(async (tx) => {
    const current = await one<Ticket>(tx, `select ${TICKET_COLUMNS} from control.tickets where id = $1::uuid for update`, [id]);
    if (!current) throw new ConflictError("Ticket neexistuje.");
    const sets: string[] = [];
    const params: unknown[] = [id];
    const set = (column: string, value: unknown, cast = "") => {
      params.push(value);
      sets.push(`${column} = $${params.length}${cast}`);
    };
    if (patch.status && patch.status !== current.status) {
      if (!canAdminTransition(current.status, patch.status)) {
        throw new InvalidTransitionError(`Ticket nejde přesunout ze stavu ${current.status} do ${patch.status}.`);
      }
      set("status", patch.status, "::control.ticket_status");
      const ts = statusTimestamps(current.status, patch.status, new Date().toISOString());
      if ("resolved_at" in ts) set("resolved_at", ts.resolved_at, "::timestamptz");
      if ("closed_at" in ts) set("closed_at", ts.closed_at, "::timestamptz");
    }
    if (patch.priority) set("priority", patch.priority, "::control.ticket_priority");
    if (patch.type) set("type", patch.type, "::control.ticket_type");
    if (patch.assigneeId !== undefined) set("assignee_id", patch.assigneeId, "::uuid");
    if (patch.githubIssueUrl !== undefined) set("github_issue_url", patch.githubIssueUrl);
    if (patch.alertId !== undefined) set("alert_id", patch.alertId, "::uuid");
    if (sets.length === 0) return current;
    const updated = (await one<Ticket>(
      tx,
      `update control.tickets set ${sets.join(", ")} where id = $1::uuid returning ${TICKET_COLUMNS}`,
      params,
    ))!;
    await audit(tx, actor, { action: "ticket.update", targetType: "ticket", targetId: id, diff: patch });
    return updated;
  });
}

/** Adds a message and moves the ticket's status the way the author's reply implies. */
export async function addMessage(
  db: Db,
  actor: Actor,
  ticketId: string,
  input: { body: string; internal?: boolean; authorName?: string | null; authorId?: string | null; attachments?: unknown[] },
): Promise<{ message: TicketMessage; ticket: Ticket }> {
  return db.transaction(async (tx) => {
    const ticket = await one<Ticket>(tx, `select ${TICKET_COLUMNS} from control.tickets where id = $1::uuid for update`, [
      ticketId,
    ]);
    if (!ticket) throw new ConflictError("Ticket neexistuje.");
    const fromClient = actor.kind === "instance";
    const internal = !fromClient && Boolean(input.internal);
    let next: TicketStatus = ticket.status;
    if (fromClient) {
      const s = statusAfterClientMessage(ticket.status);
      if (s === "rejected") throw new InvalidTransitionError("Ticket je uzavřený, založte prosím nový.");
      next = s;
    } else if (!internal) {
      next = statusAfterAdminReply(ticket.status);
    }
    const message = (await one<TicketMessage>(
      tx,
      `insert into control.ticket_messages (ticket_id, author_type, author_id, author_name, body, internal, attachments)
       values ($1::uuid, $2::control.message_author, $3::uuid, $4, $5, $6, $7::jsonb)
       returning ${MESSAGE_COLUMNS}`,
      [
        ticketId,
        fromClient ? "client" : actor.kind === "admin" ? "admin" : "system",
        actor.kind === "admin" ? actor.id : (input.authorId ?? null),
        input.authorName ?? null,
        input.body,
        internal,
        json(input.attachments ?? []),
      ],
    ))!;
    const ts = statusTimestamps(ticket.status, next, new Date().toISOString());
    const updated = (await one<Ticket>(
      tx,
      `update control.tickets
          set status = $2::control.ticket_status,
              first_response_at = case when $3::boolean and first_response_at is null then now() else first_response_at end,
              resolved_at = case when $4::boolean then null else resolved_at end,
              closed_at = case when $4::boolean then null else closed_at end,
              updated_at = now()
        where id = $1::uuid returning ${TICKET_COLUMNS}`,
      [ticketId, next, actor.kind === "admin" && !internal, "resolved_at" in ts],
    ))!;
    await audit(tx, actor, {
      action: internal ? "ticket.note" : "ticket.message",
      targetType: "ticket",
      targetId: ticketId,
      diff: next !== ticket.status ? { status: [ticket.status, next] } : undefined,
    });
    return { message, ticket: updated };
  });
}
