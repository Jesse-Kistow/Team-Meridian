// lib/events/public.ts
// Loads PUBLISHED events for the public event page and checkout.
import "server-only";
import { prisma } from "@/lib/prisma";
import { releaseExpiredOrders } from "@/lib/orders";
import { DEFAULT_TIME_ZONE } from "@/lib/location/caribbean";

// Pass the event's zone (timeZoneForCountry(event.country)) so times read as they do where it happens.
export const DISPLAY_TIME_ZONE = DEFAULT_TIME_ZONE;

const fmt = (d: Date, options: Intl.DateTimeFormatOptions, timeZone: string) => d.toLocaleString("en-US", { timeZone, ...options });

export const longDate = (d: Date, timeZone = DISPLAY_TIME_ZONE) =>
  fmt(d, { weekday: "long", month: "long", day: "numeric", year: "numeric" }, timeZone);
export const shortDate = (d: Date, timeZone = DISPLAY_TIME_ZONE) =>
  fmt(d, { weekday: "short", month: "short", day: "numeric", year: "numeric" }, timeZone);
export const time = (d: Date, timeZone = DISPLAY_TIME_ZONE) => fmt(d, { hour: "numeric", minute: "2-digit" }, timeZone);

/** A published event with its tiers, or null. Releases expired holds first so "remaining" is current. */
export async function getPublishedEvent(id: string) {
  await releaseExpiredOrders({ eventId: id });
  return prisma.event.findFirst({
    where: { id, status: "PUBLISHED" },
    include: {
      tiers: { orderBy: { priceCents: "asc" } },
      organizer: {
        select: {
          id: true,
          name: true,
          organizationName: true,
          organizerVerifiedAt: true,
          bio: true,
          website: true,
          publicContactEmail: true,
          showContactOnEvents: true,
        },
      },
    },
  });
}

type TierLike = { quantity: number; quantitySold: number; salesStart: Date | null; salesEnd: Date | null };

/** Tickets a buyer can take right now (0 outside the tier's sales window). */
export function remainingNow(tier: TierLike, now = new Date()) {
  if (tier.salesStart && tier.salesStart > now) return 0;
  if (tier.salesEnd && tier.salesEnd < now) return 0;
  return Math.max(tier.quantity - tier.quantitySold, 0);
}
