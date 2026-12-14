import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentDbUser } from "@/lib/current-user";

/** Privacy → "Download my data": everything stored about the signed-in account, as JSON. */
export async function GET() {
  const me = await getCurrentDbUser();
  if (!me) return NextResponse.json({ error: "Sign in to download your data." }, { status: 401 });

  const [orders, tickets, badges, notifications, organizerRequests, events] = await Promise.all([
    prisma.order.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        totalCents: true,
        currency: true,
        createdAt: true,
        event: { select: { title: true, startsAt: true } },
        items: { select: { quantity: true, unitPriceCents: true, tier: { select: { name: true } } } },
      },
    }),
    prisma.ticket.findMany({
      where: { ownerId: me.id },
      select: { id: true, status: true, createdAt: true, event: { select: { title: true } }, tier: { select: { name: true } }, checkIn: { select: { checkedInAt: true } } },
    }),
    prisma.userBadge.findMany({ where: { userId: me.id }, select: { awardedAt: true, badge: { select: { name: true } } } }),
    prisma.notification.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, select: { title: true, body: true, createdAt: true, readAt: true } }),
    prisma.organizerRequest.findMany({ where: { userId: me.id }, select: { organizationName: true, status: true, createdAt: true, reviewedAt: true, reviewNote: true } }),
    prisma.event.findMany({ where: { organizerId: me.id }, select: { id: true, title: true, status: true, startsAt: true, createdAt: true } }),
  ]);

  const profile: Partial<typeof me> = { ...me };
  delete profile.clerkId; // an internal sign-in id, not useful to the person
  const body = JSON.stringify(
    { exportedAt: new Date().toISOString(), profile, orders, tickets, badges, notifications, organizerRequests, eventsHosted: events },
    null,
    2,
  );
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="lyme-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
