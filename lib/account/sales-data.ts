import "server-only";
import { prisma } from "@/lib/prisma";
import type { SaleRow } from "./payouts";

/** Paid and refunded orders for every event this organizer has ever had, newest first. */
export async function getOrganizerSales(organizerId: string): Promise<SaleRow[]> {
  const orders = await prisma.order.findMany({
    where: { event: { organizerId }, status: { in: ["PAID", "REFUNDED"] } },
    orderBy: { createdAt: "desc" },
    take: 5000,
    select: {
      id: true,
      createdAt: true,
      status: true,
      totalCents: true,
      currency: true,
      event: { select: { title: true } },
      user: { select: { name: true, email: true } },
      items: { select: { quantity: true } },
    },
  });
  return orders.map((o) => ({
    orderId: o.id,
    createdAt: o.createdAt,
    eventTitle: o.event.title,
    buyerName: o.user.name,
    buyerEmail: o.user.email,
    status: o.status as "PAID" | "REFUNDED",
    tickets: o.items.reduce((sum, i) => sum + i.quantity, 0),
    totalCents: o.totalCents,
    currency: o.currency,
  }));
}
