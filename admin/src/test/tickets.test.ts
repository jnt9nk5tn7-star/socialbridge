import { describe, expect, it } from "vitest";
import { addMessage, createTicket, getTicket, listMessages, updateTicket } from "@/lib/control/ticket-store";
import { ticketFromAlert } from "@/lib/control/alert-store";
import type { Actor, Alert } from "@/lib/control/types";
import { controlDb } from "./pglite";

const admin: Actor = { kind: "admin", id: "00000000-0000-0000-0000-000000000001", role: "support" };

async function setup() {
  const { db } = await controlDb();
  await db.query("insert into auth.users (id, email) values ($1, 'podpora@example.com')", [admin.id]);
  await db.query("insert into control.admin_users (user_id, role) values ($1, 'support')", [admin.id]);
  const [i] = await db.query<{ id: string }>(
    "insert into control.instances (slug, name, plan, owner_email, status) values ('s', 'S', 'pro', 's@example.com', 'active') returning id::text as id",
  );
  const client: Actor = { kind: "instance", id: i.id };
  const ticket = await createTicket(db, client, {
    instanceId: i.id,
    type: "bug",
    title: "Post se neodeslal",
    body: "Instagram post v 10:00 zůstal ve stavu V plánu.",
    reporter: { userId: "00000000-0000-0000-0000-0000000000aa", email: "k@example.com", name: "Klára" },
    context: { url: "/plan", app_version: "1.0.0" },
  });
  return { db, client, ticket, instanceId: i.id };
}

describe("tickets", () => {
  it("creates a ticket with the client's first message", async () => {
    const { db, ticket } = await setup();
    expect(ticket).toMatchObject({ status: "new", number: 1, reporter_name: "Klára" });
    const messages = await listMessages(db, ticket.id, true);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({ author_type: "client", internal: false });
  });

  it("moves new to in progress on the first public reply and records the response time", async () => {
    const { db, ticket } = await setup();
    const { ticket: t } = await addMessage(db, admin, ticket.id, { body: "Díváme se na to." });
    expect(t.status).toBe("in_progress");
    expect(t.first_response_at).not.toBeNull();
  });

  it("keeps internal notes out of the client's view and does not count them as a response", async () => {
    const { db, ticket } = await setup();
    const { ticket: t } = await addMessage(db, admin, ticket.id, { body: "Asi vypršel token.", internal: true });
    expect(t.status).toBe("new");
    expect(t.first_response_at).toBeNull();
    expect(await listMessages(db, ticket.id, false)).toHaveLength(1);
    expect(await listMessages(db, ticket.id, true)).toHaveLength(2);
  });

  it("reopens a resolved ticket when the client replies, and refuses replies to a closed one", async () => {
    const { db, client, ticket } = await setup();
    await updateTicket(db, admin, ticket.id, { status: "resolved" });
    expect((await getTicket(db, ticket.id))?.resolved_at).not.toBeNull();

    const { ticket: reopened } = await addMessage(db, client, ticket.id, { body: "Pořád to nejde." });
    expect(reopened.status).toBe("in_progress");
    expect(reopened.resolved_at).toBeNull();

    await updateTicket(db, admin, ticket.id, { status: "closed" });
    await expect(addMessage(db, client, ticket.id, { body: "Ještě něco" })).rejects.toThrow(/uzavřený/);
  });

  it("rejects a status change the workflow does not allow", async () => {
    const { db, ticket } = await setup();
    await updateTicket(db, admin, ticket.id, { status: "resolved" });
    await expect(updateTicket(db, admin, ticket.id, { status: "waiting_on_client" })).rejects.toThrow(
      /nejde přesunout/,
    );
  });

  it("opens one ticket per alert", async () => {
    const { db, instanceId } = await setup();
    const [rule] = await db.query<{ id: string }>("select id::text as id from control.alert_rules where key = 'tokens-expired'");
    const [alert] = await db.query<Alert>(
      `insert into control.alerts (instance_id, rule_id, severity, summary, value)
       values ($1::uuid, $2::uuid, 'critical', 'Klient má vypršelé přihlášení k síti', 1)
       returning id::text as id, instance_id::text as instance_id, rule_id::text as rule_id, severity, status, summary, value,
                 opened_at, acknowledged_by, acknowledged_at, resolved_at`,
      [instanceId, rule.id],
    );
    const t1 = await ticketFromAlert(db, admin, alert);
    const t2 = await ticketFromAlert(db, admin, alert);
    expect(t1.id).toBe(t2.id);
    expect(t1).toMatchObject({ priority: "urgent", alert_id: alert.id });
  });

  it("writes every change to the audit log", async () => {
    const { db, ticket } = await setup();
    await updateTicket(db, admin, ticket.id, { priority: "high" });
    const rows = await db.query<{ action: string; actor_kind: string }>(
      "select action, actor_kind from control.audit_log order by id",
    );
    expect(rows).toEqual([
      { action: "ticket.create", actor_kind: "instance" },
      { action: "ticket.update", actor_kind: "admin" },
    ]);
  });
});
