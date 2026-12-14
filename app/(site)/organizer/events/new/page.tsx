import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentOrganizer } from "@/lib/events/organizer-data";
import NewEventForm from "./NewEventForm";

// Organizer-only: the middleware redirects everyone else, this checks verification in the
// database, and the server actions check the role again before saving.
async function NewEvent() {
  if (!(await getCurrentOrganizer())) redirect("/profile");
  return <NewEventForm />;
}

export default function NewEventPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-ink-muted">Loading…</p>}>
      <NewEvent />
    </Suspense>
  );
}
