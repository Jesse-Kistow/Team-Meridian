// Event reminders: the day before an event, everyone holding a valid ticket who has
// "Event reminders" on gets one notification. Run by the daily cron (vercel.json).
import "server-only";
import { prisma } from "@/lib/prisma";
import { timeZoneForCountry } from "@/lib/location/caribbean";

const HOURS = 60 * 60 * 1000;

/** Creates reminders for published events starting in the next `windowHours`. Returns how many were created. */
export async function sendEventReminders(now = new Date(), windowHours = 36): Promise<number> {
  const events = await prisma.event.findMany({
    where: { status: "PUBLISHED", deletedAt: null, startsAt: { gt: now, lte: new Date(now.getTime() + windowHours * HOURS) } },
    select: { id: true, title: true, startsAt: true, venue: true, country: true },
  });

  let created = 0;
  for (const event of events) {
    const href = `/events/${event.id}`;
    const owners = await prisma.ticket.findMany({
      where: {
        eventId: event.id,
        status: "VALID",
        order: { status: "PAID" },
        owner: {
          notifyEventReminders: true,
          // One reminder per person per event, however often the job runs
          notifications: { none: { type: "EVENT_REMINDER", href } },
        },
      },
      distinct: ["ownerId"],
      select: { ownerId: true },
    });
    if (owners.length === 0) continue;
    const when = event.startsAt.toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: timeZoneForCountry(event.country) });
    const result = await prisma.notification.createMany({
      data: owners.map(({ ownerId }) => ({
        userId: ownerId,
        type: "EVENT_REMINDER" as const,
        title: `${event.title} is coming up`,
        body: `${when} at ${event.venue}. Your tickets are in My Tickets.`,
        href,
      })),
    });
    created += result.count;
  }
  return created;
}
