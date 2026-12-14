// Pure helpers for the public Discover page (/events). No Prisma or Next imports, so they're unit tested.
import type { CategoryPill, EventCardData } from "../../components/discover/types";
import { isLive } from "./live";

import { DEFAULT_TIME_ZONE, caribbeanCountry, countryName, timeZoneForCountry } from "../location/caribbean";

// Date filters ("Tonight", "This weekend") use this zone unless the page passes the viewer's country's.
const DISPLAY_TIME_ZONE = DEFAULT_TIME_ZONE;

/** "SAT, OCT 24 · 2 PM" (minutes only when not on the hour). */
export function cardDateLabel(d: Date, timeZone = DISPLAY_TIME_ZONE): string {
  const day = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone });
  const minutes = Number(d.toLocaleString("en-US", { minute: "numeric", timeZone }));
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", ...(minutes ? { minute: "2-digit" } : {}), timeZone });
  return `${day} · ${time}`.toUpperCase();
}

/** Category key used in ?category=. Categories are free text on events, so compare lower-cased. */
export const categoryKey = (category: string) => category.trim().toLowerCase();

/** One pill per distinct category, in first-seen order, labelled as the organizer typed it. */
export function categoryPills(categories: string[]): CategoryPill[] {
  const seen = new Map<string, string>();
  for (const c of categories) {
    const key = categoryKey(c);
    if (key && !seen.has(key)) seen.set(key, c.trim());
  }
  return [...seen].map(([key, label]) => ({ key, label }));
}

export type DiscoverRecord = {
  id: string;
  title: string;
  venue: string;
  city: string;
  country?: string;
  imageUrl: string | null;
  startsAt: Date;
  endsAt?: Date;
  wentLiveAt?: Date | null;
  category?: string;
  tiers: { priceCents: number }[];
};

export const fromPriceCents = (tiers: { priceCents: number }[]) =>
  tiers.length ? Math.min(...tiers.map((t) => t.priceCents)) : null;

/** Discover only lists published events, so `now` alone decides whether a card shows LIVE. */
/** Dates on the card are on the clocks of the event's country. */
export function toEventCard(e: DiscoverRecord, now?: Date, timeZone = timeZoneForCountry(e.country)): EventCardData {
  const live = Boolean(now && e.endsAt && isLive({ status: "PUBLISHED", startsAt: e.startsAt, endsAt: e.endsAt, wentLiveAt: e.wentLiveAt }, now));
  return {
    id: e.id,
    title: e.title,
    dateLabel: cardDateLabel(e.startsAt, timeZone),
    // With every Caribbean country on one list, the card says which one
    locationLabel: e.country ? `${e.venue} · ${countryName(e.country)}` : e.venue,
    fromPriceCents: fromPriceCents(e.tiers),
    imageUrl: e.imageUrl,
    ...(e.category ? { category: e.category.trim() } : {}),
    ...(e.endsAt ? { dateBlock: dateBlock(e.startsAt, e.endsAt, timeZone) } : {}),
    ...(live ? { live } : {}),
  };
}

/** Reads a single string from a search param that may be missing or repeated. */
export function firstParam(v: string | string[] | undefined, maxLength = 100): string {
  const s = Array.isArray(v) ? v[0] : v;
  return (s ?? "").trim().slice(0, maxLength).trim();
}

// ---------------------------------------------------------------------------
// Discover filters (US-403). Everything travels in the URL so every chip, tile
// and "See all" link is a plain link that can be shared or bookmarked.
// ---------------------------------------------------------------------------

export type WhenFilter = "" | "tonight" | "weekend" | "week";
export type PriceFilter = "" | "free" | "under25";

export const WHEN_FILTERS: { key: Exclude<WhenFilter, "">; label: string }[] = [
  { key: "tonight", label: "Tonight" },
  { key: "weekend", label: "This weekend" },
  { key: "week", label: "Next 7 days" },
];

export const PRICE_FILTERS: { key: Exclude<PriceFilter, "">; label: string }[] = [
  { key: "under25", label: "Under $25" },
  { key: "free", label: "Free events" },
];

/** Cheapest tier must be below this to count as "Under $25". */
export const UNDER_25_CENTS = 2500;

export const parseWhen = (v: string): WhenFilter => (WHEN_FILTERS.some((w) => w.key === v) ? (v as WhenFilter) : "");
export const parsePrice = (v: string): PriceFilter => (PRICE_FILTERS.some((p) => p.key === v) ? (v as PriceFilter) : "");

/**
 * Browse topics: the "Follow your curiosity" tiles. Categories are free text, so a
 * topic matches every category containing one of its words (whole words only, so
 * "art" doesn't match "Party").
 */
export const TOPICS = [
  { key: "music", label: "Music", blurb: "Live a little louder.", words: ["music", "concert", "concerts", "jazz", "dj", "gig", "gigs"] },
  { key: "art-culture", label: "Art & culture", blurb: "See things differently.", words: ["art", "arts", "culture", "gallery", "museum", "exhibition", "theatre", "theater", "film", "comedy", "dance"] },
  { key: "food-drink", label: "Food & drink", blurb: "Taste something new.", words: ["food", "drink", "drinks", "dining", "wine", "beer", "cocktails", "tasting", "market"] },
  { key: "workshops", label: "Workshops", blurb: "Make it your own.", words: ["workshop", "workshops", "class", "classes", "craft", "crafts", "learning", "education", "pottery", "ceramics"] },
  { key: "outdoors", label: "Outdoors", blurb: "Take the scenic route.", words: ["outdoor", "outdoors", "sport", "sports", "fitness", "run", "running", "hike", "hiking", "nature", "park"] },
  { key: "nightlife", label: "Nightlife", blurb: "Stay a little later.", words: ["nightlife", "night", "party", "parties", "club", "clubs", "bar", "bars"] },
] as const;

export type TopicKey = (typeof TOPICS)[number]["key"];
export const parseTopic = (v: string): TopicKey | "" => (TOPICS.some((t) => t.key === v) ? (v as TopicKey) : "");
export const topicLabel = (key: string) => TOPICS.find((t) => t.key === key)?.label ?? "";

const wordsOf = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Does a free-text category belong to a topic? */
export function categoryInTopic(category: string, topic: TopicKey): boolean {
  const t = TOPICS.find((x) => x.key === topic);
  if (!t) return false;
  const words = wordsOf(category);
  return words.some((w) => (t.words as readonly string[]).includes(w));
}

/** The distinct categories (as stored) that a topic covers. */
export const categoriesForTopic = (categories: string[], topic: TopicKey) => categories.filter((c) => categoryInTopic(c, topic));

/** Year, month (1-12), day, weekday (0 = Sunday) and hour of an instant, read in a time zone. */
function zonedParts(d: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday,
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    second: Number(get("second")),
  };
}

/** The instant of midnight starting the given calendar day in a time zone (handles DST). */
export function zonedMidnight(year: number, month: number, day: number, timeZone = DISPLAY_TIME_ZONE): Date {
  const guess = Date.UTC(year, month - 1, day);
  // Offset of the zone at that moment, then correct once more in case midnight sits across a DST change
  const offsetAt = (t: number) => {
    const p = zonedParts(new Date(t), timeZone);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
  };
  const first = guess - offsetAt(guess);
  return new Date(guess - offsetAt(first));
}

/** Start of the day `offsetDays` after the day containing `now`, in the display zone. */
function dayStart(now: Date, offsetDays: number, timeZone: string): Date {
  const p = zonedParts(now, timeZone);
  // Date.UTC normalises day overflow (e.g. Oct 32 → Nov 1)
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + offsetDays));
  return zonedMidnight(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), timeZone);
}

/**
 * The window an event must overlap to match a date filter.
 * - tonight: the rest of today
 * - weekend: Friday to the end of Sunday (the current one when it's already the weekend)
 * - week: the next 7 days
 */
export function whenRange(when: WhenFilter, now = new Date(), timeZone = DISPLAY_TIME_ZONE): { from: Date; to: Date } | null {
  if (!when) return null;
  if (when === "tonight") return { from: now, to: dayStart(now, 1, timeZone) };
  if (when === "week") return { from: now, to: dayStart(now, 7, timeZone) };
  const { weekday } = zonedParts(now, timeZone);
  // Days from today until Friday; on Sat/Sun the weekend has already started
  const toFriday = weekday === 6 ? -1 : weekday === 0 ? -2 : 5 - weekday;
  const from = toFriday <= 0 ? now : dayStart(now, toFriday, timeZone);
  return { from, to: dayStart(now, toFriday + 3, timeZone) };
}

/** Day number, "FRI", "OCT" and "6 – 9 PM" style parts for the free-event cards. */
export function dateBlock(start: Date, end: Date, timeZone = DISPLAY_TIME_ZONE) {
  const f = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-US", { ...o, timeZone });
  const t = (d: Date) => {
    const minutes = Number(f(d, { minute: "numeric" }));
    return f(d, { hour: "numeric", ...(minutes ? { minute: "2-digit" } : {}) });
  };
  const sameDay = f(start, { dateStyle: "short" }) === f(end, { dateStyle: "short" });
  const [s, e] = [t(start), t(end)];
  // "6 PM – 9 PM" reads better as "6 – 9 PM" when both share AM/PM
  const range = !sameDay ? s : s.slice(-2) === e.slice(-2) ? `${s.slice(0, -3)} – ${e}` : `${s} – ${e}`;
  return {
    day: f(start, { day: "numeric" }),
    weekday: f(start, { weekday: "short" }).toUpperCase(),
    month: f(start, { month: "short" }).toUpperCase(),
    timeRange: range,
  };
}

export type DiscoverFilters = {
  q: string;
  category: string; // categoryKey()
  topic: TopicKey | "";
  when: WhenFilter;
  price: PriceFilter;
  city: string;
  country: string; // ISO code from the "More filters" country picker
  view: "" | "all";
};

export function parseDiscoverFilters(params: Record<string, string | string[] | undefined>): DiscoverFilters {
  return {
    q: firstParam(params.q),
    category: categoryKey(firstParam(params.category)),
    topic: parseTopic(firstParam(params.topic)),
    when: parseWhen(firstParam(params.when)),
    price: parsePrice(firstParam(params.price)),
    city: firstParam(params.city),
    country: caribbeanCountry(firstParam(params.country))?.code ?? "",
    view: firstParam(params.view) === "all" ? "all" : "",
  };
}

/** True when the page should show a results list instead of the editorial home. */
export const isFiltered = (f: DiscoverFilters) => Boolean(f.q || f.category || f.topic || f.when || f.price || f.city || f.country || f.view);

/** Builds a /events URL from the current filters plus changes; empty values are dropped. */
export function discoverHref(current: Partial<DiscoverFilters>, changes: Partial<DiscoverFilters> = {}, basePath = "/events"): string {
  const merged = { ...current, ...changes };
  const order: (keyof DiscoverFilters)[] = ["q", "category", "topic", "when", "price", "city", "country", "view"];
  const qs = new URLSearchParams();
  for (const k of order) {
    const v = merged[k];
    if (v) qs.set(k, v);
  }
  // A filter already narrows the list, so "view=all" only matters on its own
  if ([...qs.keys()].length > 1) qs.delete("view");
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}
