import type { TicketStatus } from "./types";

/** Status changes an admin may make by hand. */
const ADMIN_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  new: ["in_progress", "waiting_on_client", "resolved", "closed"],
  in_progress: ["waiting_on_client", "resolved", "closed"],
  waiting_on_client: ["in_progress", "resolved", "closed"],
  resolved: ["in_progress", "closed"],
  closed: ["in_progress"],
};

export function canAdminTransition(from: TicketStatus, to: TicketStatus): boolean {
  return from === to || ADMIN_TRANSITIONS[from].includes(to);
}

/** Timestamps that change together with a status. */
export function statusTimestamps(
  from: TicketStatus,
  to: TicketStatus,
  now: string,
): { resolved_at?: string | null; closed_at?: string | null } {
  if (from === to) return {};
  if (to === "resolved") return { resolved_at: now, closed_at: null };
  if (to === "closed") return { closed_at: now };
  // reopened or moved back into work
  return { resolved_at: null, closed_at: null };
}

/**
 * Status after a client writes to a ticket. A reply to a resolved ticket
 * reopens it; a closed ticket takes no more replies (the client opens a new one).
 */
export function statusAfterClientMessage(current: TicketStatus): TicketStatus | "rejected" {
  switch (current) {
    case "new":
      return "new";
    case "in_progress":
    case "waiting_on_client":
    case "resolved":
      return "in_progress";
    case "closed":
      return "rejected";
  }
}

/** Status after an admin posts a public reply (internal notes change nothing). */
export function statusAfterAdminReply(current: TicketStatus): TicketStatus {
  return current === "new" ? "in_progress" : current;
}
