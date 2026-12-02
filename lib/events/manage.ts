// Rules for the organizer's event actions on /organizer/events: pin, mute and delete.
// Pure (no Prisma, no Next, no Stripe) so they can be unit tested.

export type OrderForImpact = {
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED";
  userId: string;
  totalCents: number;
  ticketCount: number;
};

export type DeleteImpact = {
  /** PAID orders that will be refunded in full. */
  paidOrders: number;
  /** Tickets on those orders. */
  ticketsSold: number;
  /** Distinct buyers who get a refund. */
  attendees: number;
  refundCents: number;
  /** Checkouts still in progress. They are cancelled (and refunded if the payment lands anyway). */
  pendingOrders: number;
  /** True when the event has no orders at all, so the row can be removed outright. */
  canHardDelete: boolean;
};

export function deleteImpact(orders: OrderForImpact[]): DeleteImpact {
  const paid = orders.filter((o) => o.status === "PAID");
  return {
    paidOrders: paid.length,
    ticketsSold: paid.reduce((s, o) => s + o.ticketCount, 0),
    attendees: new Set(paid.map((o) => o.userId)).size,
    refundCents: paid.reduce((s, o) => s + o.totalCents, 0),
    pendingOrders: orders.filter((o) => o.status === "PENDING").length,
    canHardDelete: orders.length === 0,
  };
}

/**
 * Second step of deleting an event that has sales: the organizer types the event's name.
 * Spacing and letter case don't matter, so a stray space doesn't block them.
 */
export function confirmationMatches(title: string, typed: unknown): boolean {
  if (typeof typed !== "string") return false;
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  return norm(typed) !== "" && norm(typed) === norm(title);
}

/** Whether the server should insist on the typed confirmation. */
export const needsTypedConfirmation = (impact: Pick<DeleteImpact, "paidOrders" | "pendingOrders">) =>
  impact.paidOrders > 0 || impact.pendingOrders > 0;
