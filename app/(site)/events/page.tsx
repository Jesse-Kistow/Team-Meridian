import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import DiscoverPage from "@/components/discover/DiscoverPage";
import { prisma } from "@/lib/prisma";
import {
  UNDER_25_CENTS,
  categoriesForTopic,
  isFiltered,
  parseDiscoverFilters,
  toEventCard,
  whenRange,
  type DiscoverFilters,
  type TopicKey,
} from "@/lib/events/discover";
import { OTHER_CATEGORY, customCategories, discoverCategoryPills } from "@/lib/events/categories";
import type { Prisma } from "@/generated/prisma/client";
import { countryName, timeZoneForCountry } from "@/lib/location/caribbean";
import { NEAR_ME_COOKIE, parseNearMeCookie } from "@/lib/location/near-me";

const MAX_RESULTS = 50;

const cardSelect = {
  id: true,
  title: true,
  venue: true,
  city: true,
  country: true,
  category: true,
  imageUrl: true,
  startsAt: true,
  endsAt: true,
  wentLiveAt: true,
  tiers: { select: { priceCents: true } },
} satisfies Prisma.EventSelect;

/** Prisma conditions for the filters in the URL (US-402, US-403). They all combine. */
function filterWhere(f: DiscoverFilters, allCategories: string[], now: Date, timeZone: string): Prisma.EventWhereInput[] {
  const and: Prisma.EventWhereInput[] = [];
  if (f.q) {
    and.push({
      OR: [
        { title: { contains: f.q, mode: "insensitive" } },
        { description: { contains: f.q, mode: "insensitive" } },
        { venue: { contains: f.q, mode: "insensitive" } },
        { category: { contains: f.q, mode: "insensitive" } },
      ],
    });
  }
  // "Other" covers every category an organizer typed in themselves
  if (f.category === OTHER_CATEGORY) and.push({ category: { in: customCategories(allCategories) } });
  else if (f.category) and.push({ category: { equals: f.category, mode: "insensitive" } });
  if (f.topic) and.push({ category: { in: categoriesForTopic(allCategories, f.topic) } });
  if (f.city) and.push({ city: { equals: f.city, mode: "insensitive" } });
  if (f.country) and.push({ country: f.country });
  const range = whenRange(f.when, now, timeZone);
  // Anything happening during the window, including events already under way
  if (range) and.push({ startsAt: { lt: range.to }, endsAt: { gt: range.from } });
  if (f.price === "free") and.push({ tiers: { some: { priceCents: 0 } } });
  if (f.price === "under25") and.push({ tiers: { some: { priceCents: { lt: UNDER_25_CENTS } } } });
  return and;
}

// US-401 to 405: public list of PUBLISHED events that haven't ended yet.
async function Discover({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseDiscoverFilters(await searchParams);
  // Render per request: the list depends on the current time and on newly published events
  await connection();
  const now = new Date();
  // "Events near me": a country the browser worked out from the person's location. Unset = the whole Caribbean.
  const nearCountry = parseNearMeCookie((await cookies()).get(NEAR_ME_COOKIE)?.value);
  // "Tonight" and "This weekend" follow the clocks where the person is, when we know it
  const timeZone = timeZoneForCountry(nearCountry);

  // Muted events stay on sale by direct link but are left out of Discover and search
  const upcoming: Prisma.EventWhereInput = {
    status: "PUBLISHED",
    endsAt: { gt: now },
    mutedAt: null,
    ...(nearCountry ? { country: nearCountry } : {}),
  };

  // The category pills are the fixed list (plus "Other" when needed); topics and the
  // city and country pickers come from what actually has upcoming events
  const [categoryRows, cityRows, countryRows] = await Promise.all([
    prisma.event.findMany({ where: upcoming, distinct: ["category"], orderBy: { category: "asc" }, select: { category: true } }),
    prisma.event.findMany({ where: upcoming, distinct: ["city"], orderBy: { city: "asc" }, select: { city: true } }),
    prisma.event.findMany({ where: upcoming, distinct: ["country"], select: { country: true } }),
  ]);
  const allCategories = categoryRows.map((c) => c.category);
  const shared = {
    nearCountry,
    filters,
    categories: discoverCategoryPills(allCategories),
    cities: [...new Set(cityRows.map((c) => c.city.trim()).filter(Boolean))],
    countries: countryRows
      .map((c) => ({ code: c.country, name: countryName(c.country) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };

  if (isFiltered(filters)) {
    const events = await prisma.event.findMany({
      where: { ...upcoming, AND: filterWhere(filters, allCategories, now, timeZone) },
      orderBy: { startsAt: "asc" },
      take: MAX_RESULTS,
      select: cardSelect,
    });
    return <DiscoverPage {...shared} mode="results" results={events.map((e) => toEventCard(e, now))} />;
  }

  const [next, free, withImages] = await Promise.all([
    // Spotlight (1) + "Worth going out for" (2) + "Your next you had to be there" (4)
    prisma.event.findMany({ where: upcoming, orderBy: { startsAt: "asc" }, take: 7, select: cardSelect }),
    prisma.event.findMany({
      where: { ...upcoming, tiers: { some: { priceCents: 0 } } },
      orderBy: { startsAt: "asc" },
      take: 3,
      select: cardSelect,
    }),
    // Photos for the guide cards, taken from upcoming events in each guide's topic
    prisma.event.findMany({
      where: { ...upcoming, imageUrl: { not: null } },
      orderBy: { startsAt: "asc" },
      take: 30,
      select: { category: true, imageUrl: true },
    }),
  ]);
  const imageFor = (topic: TopicKey) => withImages.find((e) => categoriesForTopic([e.category], topic).length)?.imageUrl ?? null;

  const cards = next.map((e) => toEventCard(e, now));
  return (
    <DiscoverPage
      {...shared}
      mode="home"
      // tag and tagline aren't stored on events, so the spotlight card shows without them
      featured={cards[0] ?? null}
      picks={cards.slice(1, 3)}
      more={cards.slice(3, 7)}
      free={free.map((e) => toEventCard(e, now))}
      guideImages={{ nightlife: imageFor("nightlife"), workshops: imageFor("workshops") }}
    />
  );
}

// Reading searchParams needs a <Suspense> boundary under Cache Components.
export default function EventsPage({ searchParams }: PageProps<"/events">) {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-ink-muted">Loading events…</p>}>
      <Discover searchParams={searchParams} />
    </Suspense>
  );
}
