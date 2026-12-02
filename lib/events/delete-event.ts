// Deleting an event from /organizer/events.
//
// An event nobody ever ordered from is removed outright. Once orders exist the row
// has to stay (orders, tickets and Stripe records point at it), so instead we:
//   1. set it to CANCELLED, which stops new checkouts and hides it from the public,
//   2. cancel checkouts still in progress,
//   3. refund every PAID order in full through Stripe and cancel its tickets,
//   4. mark it deleted so it leaves the organizer's list.
// Every step can be run again: if a refund fails the event stays CANCELLED and
// visible, and pressing Delete again retries only what is left. Stripe refunds use
// an idempotency key per order, so a retry can never refund twice.
import "server-only";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { releaseOrder } from "@/lib/orders";
import { deleteImpact, type DeleteImpact } from "./manage";

export async function loadDeleteImpact(eventId: string, organizerId: string): Promise<(DeleteImpact & { title: string }) | null> {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizerId, deletedAt: null },
    select: {
      title: true,
      orders: {
        select: { status: true, userId: true, totalCents: true, items: { select: { quantity: true } } },
      },
    },
  });
  if (!event) return null;
  const impact = deleteImpact(
    event.orders.map((o) => ({
      status: o.status,
      userId: o.userId,
      totalCents: o.totalCents,
      ticketCount: o.items.reduce((s, i) => s + i.quantity, 0),
    })),
  );
  return { ...impact, title: event.title };
}

/** The PaymentIntent behind a Checkout Session, if the buyer actually paid. */
async function paidPaymentIntent(sessionId: string): Promise<string | null> {
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") return null;
  const pi = session.payment_intent;
  return typeof pi === "string" ? pi : (pi?.id ?? null);
}

async function refundPaymentIntent(paymentIntent: string, orderId: string, eventId: string) {
  try {
    await stripe.refunds.create(
      { payment_intent: paymentIntent, metadata: { orderId, eventId, reason: "event_deleted" } },
      { idempotencyKey: `refund-event-deleted-${orderId}` },
    );
  } catch (error) {
    // Already refunded (for example by hand in the Stripe dashboard): nothing left to do
    if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "charge_already_refunded") return;
    throw error;
  }
}

/** Marks a refunded order and its tickets, and tells the buyer. Only changes an order once. */
async function recordRefund(orderId: string, fromStatus: "PAID" | "PENDING", eventTitle: string) {
  await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: { id: orderId, status: fromStatus },
      data: { status: "REFUNDED", expiresAt: null },
    });
    if (changed.count === 0) return;
    await tx.ticket.updateMany({ where: { orderId }, data: { status: "CANCELLED" } });
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: { userId: true, totalCents: true } });
    await tx.notification.create({
      data: {
        userId: order.userId,
        type: "GENERAL",
        title: `${eventTitle} has been cancelled`,
        body: `The organizer cancelled this event. Your tickets are void and $${(order.totalCents / 100).toFixed(2)} is being refunded to your original payment method.`,
        href: "/my-tickets",
      },
    });
  });
}

export type DeleteOutcome =
  | { ok: true; deleted: "removed" | "refunded"; refundedOrders: number; refundCents: number }
  | { ok: false; error: string };

export async function deleteEventAndRefund(eventId: string, organizerId: string): Promise<DeleteOutcome> {
  const event = await prisma.event.findFirst({
    where: { id: eventId, organizerId, deletedAt: null },
    select: { id: true, title: true, _count: { select: { orders: true } } },
  });
  if (!event) return { ok: false, error: "Event not found." };

  // Nothing was ever ordered: remove it (tiers go with it).
  if (event._count.orders === 0) {
    const removed = await prisma.event.deleteMany({ where: { id: event.id, orders: { none: {} } } });
    if (removed.count === 1) return { ok: true, deleted: "removed", refundedOrders: 0, refundCents: 0 };
    // A checkout started in the meantime: fall through to the refund path.
  }

  // 1. Stop sales first so no new orders appear while we work.
  await prisma.event.update({ where: { id: event.id }, data: { status: "CANCELLED", pinnedAt: null } });

  const failures: string[] = [];
  let refundedOrders = 0;
  let refundCents = 0;

  // 2. Checkouts in progress. Close the Stripe page; if the buyer had already paid, refund them.
  const pending = await prisma.order.findMany({
    where: { eventId: event.id, status: "PENDING" },
    select: { id: true, stripeSessionId: true, totalCents: true },
  });
  for (const order of pending) {
    try {
      if (order.stripeSessionId) {
        try {
          await stripe.checkout.sessions.expire(order.stripeSessionId);
        } catch {
          // Already complete or expired. Check whether money moved.
          const pi = await paidPaymentIntent(order.stripeSessionId);
          if (pi) {
            await refundPaymentIntent(pi, order.id, event.id);
            await recordRefund(order.id, "PENDING", event.title);
            refundedOrders++;
            refundCents += order.totalCents;
            continue;
          }
        }
      }
      // If a slow bank payment still lands later, the webhook sees the event is
      // cancelled and refunds it (see markOrderPaid).
      await releaseOrder(order.id, "CANCELLED");
    } catch (error) {
      console.error(`deleteEvent: couldn't close pending order ${order.id}`, error);
      failures.push(order.id);
    }
  }

  // 3. Refund every paid order in full.
  const paid = await prisma.order.findMany({
    where: { eventId: event.id, status: "PAID" },
    select: { id: true, stripeSessionId: true, totalCents: true },
  });
  for (const order of paid) {
    try {
      // Orders without a Stripe session were never charged (seed data), so there is no money to return.
      const pi = order.stripeSessionId ? await paidPaymentIntent(order.stripeSessionId) : null;
      if (pi) await refundPaymentIntent(pi, order.id, event.id);
      await recordRefund(order.id, "PAID", event.title);
      refundedOrders++;
      refundCents += order.totalCents;
    } catch (error) {
      console.error(`deleteEvent: refund failed for order ${order.id}`, error);
      failures.push(order.id);
    }
  }

  if (failures.length) {
    return {
      ok: false,
      error: `Refunded ${refundedOrders} order${refundedOrders === 1 ? "" : "s"}, but ${failures.length} couldn't be refunded yet. The event is cancelled and off sale. Press Delete again to retry the rest.`,
    };
  }

  // 4. Everyone is refunded: take it off the organizer's list.
  await prisma.event.update({ where: { id: event.id }, data: { deletedAt: new Date() } });
  return { ok: true, deleted: "refunded", refundedOrders, refundCents };
}
