import { describe, expect, it } from "vitest";
import {
  cardDateLabel,
  categoriesForTopic,
  categoryInTopic,
  categoryPills,
  dateBlock,
  discoverHref,
  firstParam,
  fromPriceCents,
  isFiltered,
  parseDiscoverFilters,
  toEventCard,
  whenRange,
  zonedMidnight,
} from "./discover";

describe("cardDateLabel", () => {
  it("formats in the display time zone, minutes only when needed", () => {
    expect(cardDateLabel(new Date("2026-10-24T18:00:00Z"))).toBe("SAT, OCT 24 · 2 PM");
    expect(cardDateLabel(new Date("2026-10-24T18:30:00Z"))).toBe("SAT, OCT 24 · 2:30 PM");
  });
});

describe("categoryPills", () => {
  it("dedupes case-insensitively and keeps the first label", () => {
    expect(categoryPills(["Music", "food", "music ", "Food", ""])).toEqual([
      { key: "music", label: "Music" },
      { key: "food", label: "food" },
    ]);
  });
});

describe("fromPriceCents / toEventCard", () => {
  it("uses the cheapest tier, or null with no tiers", () => {
    expect(fromPriceCents([{ priceCents: 2500 }, { priceCents: 1800 }])).toBe(1800);
    expect(fromPriceCents([])).toBeNull();
  });
  it("maps a row to a card", () => {
    const card = toEventCard({
      id: "e1",
      title: "After Hours",
      venue: "The Glasshouse",
      city: "Brooklyn, NY",
      imageUrl: null,
      startsAt: new Date("2026-10-23T23:00:00Z"),
      tiers: [{ priceCents: 3500 }],
    });
    expect(card).toEqual({
      id: "e1",
      title: "After Hours",
      dateLabel: "FRI, OCT 23 · 7 PM",
      locationLabel: "The Glasshouse",
      fromPriceCents: 3500,
      imageUrl: null,
    });
  });
});

describe("firstParam", () => {
  it("handles missing, repeated and long values", () => {
    expect(firstParam(undefined)).toBe("");
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam(" x ".repeat(100), 5)).toBe("x  x");
  });
});

describe("toEventCard extras", () => {
  it("adds the category and a date block when given", () => {
    const card = toEventCard({
      id: "e2",
      title: "Gallery Walk",
      venue: "Chelsea",
      city: "New York",
      category: " Art & Culture ",
      imageUrl: null,
      startsAt: new Date("2026-10-23T22:00:00Z"),
      endsAt: new Date("2026-10-24T01:00:00Z"),
      tiers: [{ priceCents: 0 }],
    });
    expect(card.category).toBe("Art & Culture");
    expect(card.dateBlock).toEqual({ day: "23", weekday: "FRI", month: "OCT", timeRange: "6 – 9 PM" });
  });

  it("marks the card live while the event is happening, or after the organizer went live", () => {
    const e = {
      id: "e3",
      title: "Gallery Walk",
      venue: "Chelsea",
      city: "New York",
      imageUrl: null,
      startsAt: new Date("2026-10-23T22:00:00Z"),
      endsAt: new Date("2026-10-24T01:00:00Z"),
      tiers: [],
    };
    expect(toEventCard(e, new Date("2026-10-23T23:00:00Z")).live).toBe(true);
    expect(toEventCard(e, new Date("2026-10-23T21:00:00Z")).live).toBeUndefined();
    expect(toEventCard(e, new Date("2026-10-24T01:00:00Z")).live).toBeUndefined();
    expect(toEventCard({ ...e, wentLiveAt: new Date("2026-10-23T20:30:00Z") }, new Date("2026-10-23T21:00:00Z")).live).toBe(true);
  });
});

describe("dateBlock", () => {
  it("keeps both AM/PM markers when they differ, and minutes when needed", () => {
    expect(dateBlock(new Date("2026-10-25T15:00:00Z"), new Date("2026-10-25T18:30:00Z")).timeRange).toBe("11 AM – 2:30 PM");
  });
  it("shows only the start time for multi-day events", () => {
    expect(dateBlock(new Date("2026-10-25T15:00:00Z"), new Date("2026-10-27T18:00:00Z")).timeRange).toBe("11 AM");
  });
});

describe("topics", () => {
  it("matches whole words in free-text categories", () => {
    expect(categoryInTopic("Art & Culture", "art-culture")).toBe(true);
    expect(categoryInTopic("Arts", "art-culture")).toBe(true);
    expect(categoryInTopic("Party", "art-culture")).toBe(false);
    expect(categoryInTopic("Food & Drink", "food-drink")).toBe(true);
    expect(categoryInTopic("Sports", "outdoors")).toBe(true);
  });
  it("lists the stored categories a topic covers", () => {
    expect(categoriesForTopic(["Music", "Jazz night", "Technology"], "music")).toEqual(["Music", "Jazz night"]);
  });
});

describe("zonedMidnight / whenRange", () => {
  it("finds midnight across DST in zones that observe it", () => {
    const ny = "America/New_York";
    expect(zonedMidnight(2026, 7, 1, ny).toISOString()).toBe("2026-07-01T04:00:00.000Z");
    expect(zonedMidnight(2026, 12, 1, ny).toISOString()).toBe("2026-12-01T05:00:00.000Z");
    expect(zonedMidnight(2026, 11, 1, ny).toISOString()).toBe("2026-11-01T04:00:00.000Z"); // DST ends that morning
  });
  it("defaults to Trinidad and Tobago time (UTC-4 all year)", () => {
    expect(zonedMidnight(2026, 7, 1).toISOString()).toBe("2026-07-01T04:00:00.000Z");
    expect(zonedMidnight(2026, 12, 1).toISOString()).toBe("2026-12-01T04:00:00.000Z");
  });
  it("tonight runs from now to midnight", () => {
    const now = new Date("2026-12-03T16:00:00Z"); // Thu noon in Port of Spain
    expect(whenRange("tonight", now)).toEqual({ from: now, to: new Date("2026-12-04T04:00:00Z") });
    // Kingston is an hour behind
    expect(whenRange("tonight", now, "America/Jamaica")).toEqual({ from: now, to: new Date("2026-12-04T05:00:00Z") });
  });
  it("this weekend is the coming Friday to Sunday night", () => {
    const thu = new Date("2026-12-03T16:00:00Z");
    expect(whenRange("weekend", thu)).toEqual({ from: new Date("2026-12-04T04:00:00Z"), to: new Date("2026-12-07T04:00:00Z") });
  });
  it("on a Saturday the weekend starts now", () => {
    const sat = new Date("2026-12-05T20:00:00Z");
    expect(whenRange("weekend", sat)).toEqual({ from: sat, to: new Date("2026-12-07T04:00:00Z") });
  });
  it("late Sunday night still counts as the weekend", () => {
    const sunNight = new Date("2026-12-07T03:00:00Z"); // Sun 11 PM in Port of Spain, already Monday in UTC
    expect(whenRange("weekend", sunNight)).toEqual({ from: sunNight, to: new Date("2026-12-07T04:00:00Z") });
  });
  it("next 7 days, and no filter", () => {
    const now = new Date("2026-12-03T16:00:00Z");
    expect(whenRange("week", now)?.to).toEqual(new Date("2026-12-10T04:00:00Z"));
    expect(whenRange("", now)).toBeNull();
  });
});

describe("parseDiscoverFilters / discoverHref", () => {
  it("drops unknown values", () => {
    const f = parseDiscoverFilters({ q: " jazz ", topic: "bogus", when: "weekend", price: "cheap", category: "Music", view: "all" });
    expect(f).toEqual({ q: "jazz", category: "music", topic: "", when: "weekend", price: "", city: "", country: "", view: "all" });
    expect(isFiltered(f)).toBe(true);
    expect(isFiltered(parseDiscoverFilters({}))).toBe(false);
  });
  it("only accepts Caribbean country codes", () => {
    expect(parseDiscoverFilters({ country: "jm" }).country).toBe("JM");
    expect(parseDiscoverFilters({ country: "US" }).country).toBe("");
    expect(discoverHref({ country: "JM" }, { price: "free" })).toBe("/events?price=free&country=JM");
  });
  it("builds links that keep the other filters", () => {
    expect(discoverHref({ q: "jazz", when: "tonight" }, { price: "free" })).toBe("/events?q=jazz&when=tonight&price=free");
    expect(discoverHref({ q: "jazz", when: "tonight" }, { when: "" })).toBe("/events?q=jazz");
    expect(discoverHref({}, { topic: "art-culture" })).toBe("/events?topic=art-culture");
    expect(discoverHref({}, { view: "all" })).toBe("/events?view=all");
    expect(discoverHref({ view: "all" }, { price: "free" })).toBe("/events?price=free");
    expect(discoverHref({ city: "New York" }, { category: "food & drink" })).toBe("/events?category=food+%26+drink&city=New+York");
    expect(discoverHref({})).toBe("/events");
  });
});
