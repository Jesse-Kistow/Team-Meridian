export type EventCardData = {
  id: string;
  title: string;
  dateLabel: string; // e.g. "SAT, OCT 24 · 2 PM"
  locationLabel: string; // e.g. "Chelsea"
  fromPriceCents: number | null; // lowest tier price; null = no tiers yet
  imageUrl: string | null;
  category?: string; // as the organizer typed it, e.g. "Food & drink"
  live?: boolean; // happening right now: show the red LIVE badge
  /** Calendar-style parts for the free-event cards. */
  dateBlock?: { day: string; weekday: string; month: string; timeRange: string };
};

export type FeaturedEvent = EventCardData & {
  tag?: string; // e.g. "THE WEEKEND EDIT"
  tagline?: string; // short line under the title
};

export type CategoryPill = { key: string; label: string };
