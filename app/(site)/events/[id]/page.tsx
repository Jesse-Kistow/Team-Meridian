import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import EventDetail from "@/components/event/EventDetail";
import { prisma } from "@/lib/prisma";
import { getPublishedEvent, longDate, remainingNow, time } from "@/lib/events/public";
import { isLive } from "@/lib/events/live";
import { countryName, timeZoneForCountry } from "@/lib/location/caribbean";

async function EventContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Render per request: ticket availability depends on the current time
  await connection();
  const event = await getPublishedEvent(id);
  if (!event) notFound();

  const eventCount = await prisma.event.count({
    where: { organizerId: event.organizer.id, status: "PUBLISHED" },
  });
  const fromPriceCents = event.tiers.length ? Math.min(...event.tiers.map((t) => t.priceCents)) : null;
  const soldOut = event.tiers.length > 0 && event.tiers.every((t) => remainingNow(t) === 0);

  const zone = timeZoneForCountry(event.country);
  const zoneLabel = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" })
    .formatToParts(event.startsAt)
    .find((part) => part.type === "timeZoneName")?.value ?? "";

  return (
    <EventDetail
      event={{
        id: event.id,
        title: event.title,
        category: event.category,
        description: event.description,
        imageUrl: event.imageUrl,
        dateLabel: longDate(event.startsAt, zone),
        timeLabel: `${time(event.startsAt, zone)} – ${time(event.endsAt, zone)} ${zoneLabel}`,
        venue: event.venue,
        address: `${event.city}, ${countryName(event.country)}`,
        live: isLive(event, new Date()),
      }}
      organizer={{
        name: event.organizer.organizationName ?? event.organizer.name,
        eventCount,
        verified: Boolean(event.organizer.organizerVerifiedAt),
        bio: event.organizer.bio,
        website: event.organizer.website,
        // Only if the organizer turned it on (Notifications & privacy)
        contactEmail: event.organizer.showContactOnEvents ? event.organizer.publicContactEmail : null,
      }}
      fromPriceCents={fromPriceCents}
      soldOut={soldOut}
    />
  );
}

// Reading `params` needs a <Suspense> boundary under Cache Components.
export default function EventPage({ params }: PageProps<"/events/[id]">) {
  return (
    <Suspense>
      <EventContent params={params} />
    </Suspense>
  );
}
