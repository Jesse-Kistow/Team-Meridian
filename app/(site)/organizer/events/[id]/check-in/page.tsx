import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getCurrentOrganizer } from "@/lib/events/organizer-data";
import { formatDateLabel, isLive } from "@/lib/events/organizer-view";
import { getCheckInCounts, getOwnedEvent } from "@/lib/checkin/check-in";
import CheckInClient from "./CheckInClient";
import { timeZoneForCountry } from "@/lib/location/caribbean";

// US-701 to 706: door check-in for an event you own. Other organizers get a 404,
// and the server actions refuse them too (403).
async function CheckIn({ params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentOrganizer();
  if (!me) redirect("/profile");

  const { id } = await params;
  // Render per request: the counts and the LIVE badge change all the time
  await connection();
  const event = await getOwnedEvent(id, me.id);
  if (!event) notFound();

  const { sold, checkedIn } = await getCheckInCounts(event.id);
  const now = new Date();

  return (
    <CheckInClient
      event={{
        id: event.id,
        title: event.title,
        dateLabel: formatDateLabel(event.startsAt, timeZoneForCountry(event.country)),
        locationLabel: event.venue,
        imageUrl: event.imageUrl,
        status: event.status,
        isLive: isLive(event, now),
      }}
      sold={sold}
      checkedIn={checkedIn}
    />
  );
}

export default function CheckInPage({ params }: PageProps<"/organizer/events/[id]/check-in">) {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-ink-muted">Loading check-in…</p>}>
      <CheckIn params={params} />
    </Suspense>
  );
}
