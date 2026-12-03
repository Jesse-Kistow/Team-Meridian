"use server";

// Row actions on /organizer/events: pin, mute, go live and delete. Every action checks that
// the signed-in organizer owns the event; another organizer's event looks missing.
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentOrganizer } from "@/lib/events/organizer-data";
import { deleteEventAndRefund, loadDeleteImpact } from "@/lib/events/delete-event";
import { confirmationMatches, needsTypedConfirmation, type DeleteImpact } from "@/lib/events/manage";

export type ActionResult = { ok: true } | { ok: false; error: string };

function refresh(eventId: string) {
  revalidatePath("/organizer/events");
  revalidatePath(`/organizer/events/${eventId}`);
  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
}

async function updateOwnEvent(eventId: unknown, data: { pinnedAt?: Date | null; mutedAt?: Date | null; wentLiveAt?: Date | null }): Promise<ActionResult> {
  const organizer = await getCurrentOrganizer();
  if (!organizer) return { ok: false, error: "Only organizers can change events." };
  if (typeof eventId !== "string" || !eventId) return { ok: false, error: "Event not found." };

  const changed = await prisma.event.updateMany({ where: { id: eventId, organizerId: organizer.id, deletedAt: null }, data });
  if (changed.count === 0) return { ok: false, error: "Event not found." };
  refresh(eventId);
  return { ok: true };
}

/** Pinned events stay at the top of the organizer's list. */
export async function setEventPinned(eventId: string, pinned: boolean) {
  return updateOwnEvent(eventId, { pinnedAt: pinned ? new Date() : null });
}

/** Muted events are left out of Discover and search. Their page, checkout and tickets keep working. */
export async function setEventMuted(eventId: string, muted: boolean) {
  return updateOwnEvent(eventId, { mutedAt: muted ? new Date() : null });
}

/**
 * "Go live now": the organizer starts the event before its scheduled start. It stays
 * live until its end time. Only published events that haven't ended can go live.
 */
export async function goLiveNow(eventId: string): Promise<ActionResult> {
  const organizer = await getCurrentOrganizer();
  if (!organizer) return { ok: false, error: "Only organizers can change events." };
  if (typeof eventId !== "string" || !eventId) return { ok: false, error: "Event not found." };

  const event = await prisma.event.findFirst({
    where: { id: eventId, organizerId: organizer.id, deletedAt: null },
    select: { status: true, endsAt: true },
  });
  if (!event) return { ok: false, error: "Event not found." };
  if (event.status !== "PUBLISHED") return { ok: false, error: "Publish the event before going live." };
  const now = new Date();
  if (event.endsAt <= now) return { ok: false, error: "This event has already ended." };

  await prisma.event.updateMany({ where: { id: eventId, organizerId: organizer.id, wentLiveAt: null }, data: { wentLiveAt: now } });
  refresh(eventId);
  return { ok: true };
}

/** Undo "Go live now". Events past their start time stay live anyway. */
export async function undoGoLive(eventId: string) {
  return updateOwnEvent(eventId, { wentLiveAt: null });
}

/** Step 1 of deleting: what deleting would do (refunds, tickets cancelled). */
export async function getDeleteImpact(eventId: string): Promise<{ ok: true; impact: DeleteImpact & { title: string } } | { ok: false; error: string }> {
  const organizer = await getCurrentOrganizer();
  if (!organizer) return { ok: false, error: "Only organizers can delete events." };
  if (typeof eventId !== "string" || !eventId) return { ok: false, error: "Event not found." };
  const impact = await loadDeleteImpact(eventId, organizer.id);
  return impact ? { ok: true, impact } : { ok: false, error: "Event not found." };
}

/**
 * Step 2 of deleting. When anyone has paid (or is paying), the organizer must type the
 * event's name, and the server checks it again against the current sales.
 */
export async function deleteEvent(eventId: string, confirmation: string): Promise<ActionResult & { message?: string }> {
  const organizer = await getCurrentOrganizer();
  if (!organizer) return { ok: false, error: "Only organizers can delete events." };
  if (typeof eventId !== "string" || !eventId) return { ok: false, error: "Event not found." };

  const impact = await loadDeleteImpact(eventId, organizer.id);
  if (!impact) return { ok: false, error: "Event not found." };
  if (needsTypedConfirmation(impact) && !confirmationMatches(impact.title, confirmation)) {
    return { ok: false, error: "Type the event name exactly to confirm." };
  }

  let result: Awaited<ReturnType<typeof deleteEventAndRefund>>;
  try {
    result = await deleteEventAndRefund(eventId, organizer.id);
  } catch (error) {
    console.error("deleteEvent failed", error);
    result = { ok: false, error: "Couldn't finish deleting the event. Please try again; refunds already sent won't be repeated." };
  }
  refresh(eventId);
  if (!result.ok) return result;

  const money = (result.refundCents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
  return {
    ok: true,
    message:
      result.refundedOrders > 0
        ? `“${impact.title}” was deleted and ${money} was refunded across ${result.refundedOrders} order${result.refundedOrders === 1 ? "" : "s"}.`
        : `“${impact.title}” was deleted.`,
  };
}
