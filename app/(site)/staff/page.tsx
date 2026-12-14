import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentDbUser } from "@/lib/current-user";
import { getStaffEvents } from "@/lib/checkin/check-in";
import { formatDateLabel, isLive } from "@/lib/events/organizer-view";
import SettingsShell from "@/components/settings/SettingsShell";
import LiveBadge from "@/components/LiveBadge";
import { timeZoneForCountry } from "@/lib/location/caribbean";

export const metadata = { title: "Door staff" };

// Events whose organizers added you as check-in staff (Team & permissions)
async function StaffEvents() {
  const me = await getCurrentDbUser();
  if (!me) redirect("/sign-in");
  await connection();
  const now = new Date();
  const events = await getStaffEvents(me.email, now);

  return (
    <SettingsShell
      eyebrow="DOOR STAFF"
      title="Events you check people in to"
      description={`Organizers added ${me.email} to their team. You can scan tickets at these events, and nothing else.`}
    >
      {events.length === 0 ? (
        <p className="rounded-[20px] border border-zinc-200 bg-white p-7 text-sm text-zinc-600">
          No events right now. When an organizer adds this email to their team, their upcoming events show up here.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {events.map((event) => (
            <li key={event.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-zinc-200 bg-white p-6">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-lg font-extrabold text-neutral-800">
                  {event.title} <LiveBadge live={isLive(event, now)} />
                </p>
                <p className="mt-1 text-sm text-zinc-600">
                  {formatDateLabel(event.startsAt, timeZoneForCountry(event.country))} · {event.venue} · by {event.organizer.organizationName ?? event.organizer.name}
                </p>
              </div>
              <Link
                href={`/staff/events/${event.id}`}
                className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-hover"
              >
                Open door check-in<span className="sr-only"> for {event.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SettingsShell>
  );
}

export default function StaffPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-zinc-600">Loading…</p>}>
      <StaffEvents />
    </Suspense>
  );
}
