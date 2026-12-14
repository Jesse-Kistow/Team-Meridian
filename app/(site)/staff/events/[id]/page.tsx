import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getCurrentDbUser } from "@/lib/current-user";
import { formatDateLabel, isLive } from "@/lib/events/organizer-view";
import { getCheckInCounts, getStaffEvent } from "@/lib/checkin/check-in";
import CheckInClient from "@/app/(site)/organizer/events/[id]/check-in/CheckInClient";
import { timeZoneForCountry } from "@/lib/location/caribbean";

// Door check-in for check-in staff. The server actions check team membership again.
async function StaffCheckIn({ params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentDbUser();
  if (!me) redirect("/sign-in");
  const { id } = await params;
  await connection();
  const event = await getStaffEvent(id, me.email);
  if (!event) notFound();

  const { sold, checkedIn } = await getCheckInCounts(event.id);
  return (
    <CheckInClient
      staff
      event={{
        id: event.id,
        title: event.title,
        dateLabel: formatDateLabel(event.startsAt, timeZoneForCountry(event.country)),
        locationLabel: event.venue,
        imageUrl: event.imageUrl,
        status: event.status,
        isLive: isLive(event, new Date()),
      }}
      sold={sold}
      checkedIn={checkedIn}
    />
  );
}

export default function StaffCheckInPage({ params }: PageProps<"/staff/events/[id]">) {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-zinc-600">Loading check-in…</p>}>
      <StaffCheckIn params={params} />
    </Suspense>
  );
}
