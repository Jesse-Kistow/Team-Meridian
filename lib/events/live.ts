// When an event counts as "live". Shared by the organizer screens and the attendee
// pages (Discover, the event page, My Tickets) so every LIVE badge agrees.
// Pure, so it's unit tested (see organizer-view.test.ts and live.test.ts).

export type LiveFields = {
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  startsAt: Date;
  endsAt: Date;
  wentLiveAt?: Date | null;
};

/**
 * An event is live while it's published and happening: from its start time (or from
 * when the organizer pressed "Go live now", if that was earlier) until its end time.
 */
export function isLive(event: LiveFields, now: Date): boolean {
  if (event.status !== "PUBLISHED" || now >= event.endsAt) return false;
  return event.startsAt <= now || (event.wentLiveAt != null && event.wentLiveAt <= now);
}

/** "Go live now" is offered for published events that haven't started or ended yet. */
export function canGoLive(event: LiveFields, now: Date): boolean {
  return event.status === "PUBLISHED" && now < event.endsAt && !isLive(event, now);
}

/** True when the event is live only because the organizer went live early, so it can be undone. */
export function wentLiveEarly(event: LiveFields, now: Date): boolean {
  return isLive(event, now) && event.startsAt > now;
}
