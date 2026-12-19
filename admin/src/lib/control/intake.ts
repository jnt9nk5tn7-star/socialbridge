/** What a client sees of a ticket: no assignee, alert or GitHub link. */
export function publicTicket(t: {
  id: string;
  number: number;
  type: string;
  status: string;
  title: string;
  created_at: unknown;
  updated_at: unknown;
  resolved_at: unknown;
}) {
  return {
    id: t.id,
    number: t.number,
    type: t.type,
    status: t.status,
    title: t.title,
    created_at: t.created_at,
    updated_at: t.updated_at,
    resolved_at: t.resolved_at,
  };
}
