/**
 * Demo seed: puts a handful of upcoming showcase events on the PUBLIC DEMO database,
 * so the first people who open the demo see a full Discover page instead of an empty one.
 *
 * Unlike prisma/seed.ts it is safe for the demo database:
 * - it only adds published, upcoming events owned by one fake organizer ("LYME Demo Events");
 * - it never creates orders, tickets or notifications and never touches real users;
 * - every row it writes has an id starting with "demo_", and running it again only refreshes
 *   those rows (dates move forward so the events stay upcoming).
 *
 * Run against the demo database (DATABASE_URL = that database's direct connection string):
 *   DEMO_SEED_ALLOW=true npm run seed:demo
 * Take the showcase events down again (events someone bought tickets for are cancelled, not deleted):
 *   DEMO_SEED_ALLOW=true npm run seed:demo -- --remove
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

if (process.env.DEMO_SEED_ALLOW !== "true") {
  console.error("Refusing to run. Set DEMO_SEED_ALLOW=true for this command only (do not put it in Vercel).");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const ORGANIZER_ID = "demo_org";
const DAY = 24 * 60 * 60 * 1000;

/** A date `days` from today at `hourLocal` o'clock Trinidad time (UTC-4, no daylight saving). */
const daysFromNow = (days: number, hourLocal: number) => {
  const date = new Date(Date.now() + days * DAY);
  date.setUTCHours(hourLocal + 4, 0, 0, 0);
  return date;
};
const plusHours = (date: Date, h: number) => new Date(date.getTime() + h * 60 * 60 * 1000);

type DemoEvent = {
  key: string;
  title: string;
  description: string;
  category: string;
  venue: string;
  city: string;
  country: string;
  inDays: number;
  hour: number;
  hours: number;
  tiers: { key: string; name: string; description?: string; priceCents: number; quantity: number }[];
};

const EVENTS: DemoEvent[] = [
  {
    key: "fete",
    title: "Sunset Soca Fete",
    description: "Soca, steelpan and a sunset over the Gulf of Paria. DJs from 4pm, live band from 7pm.",
    category: "Music",
    venue: "Chaguaramas Boardwalk",
    city: "Chaguaramas",
    country: "TT",
    inDays: 6,
    hour: 16,
    hours: 6,
    tiers: [
      { key: "ga", name: "General", priceCents: 2500, quantity: 400 },
      { key: "vip", name: "VIP", description: "Shaded deck and two drinks", priceCents: 6000, quantity: 60 },
    ],
  },
  {
    key: "tech",
    title: "Caribbean Dev Meetup",
    description: "Lightning talks, demos and networking for developers and designers across the region.",
    category: "Technology",
    venue: "UWI St. Augustine, Engineering Block",
    city: "St. Augustine",
    country: "TT",
    inDays: 3,
    hour: 18,
    hours: 3,
    tiers: [{ key: "free", name: "Free entry", priceCents: 0, quantity: 120 }],
  },
  {
    key: "food",
    title: "Kingston Street Food Festival",
    description: "Thirty vendors, jerk pits, live music and a dessert alley.",
    category: "Food & Drink",
    venue: "Emancipation Park",
    city: "Kingston",
    country: "JM",
    inDays: 12,
    hour: 12,
    hours: 8,
    tiers: [
      { key: "std", name: "Entry", priceCents: 1500, quantity: 600 },
      { key: "tasting", name: "Tasting pass", description: "Entry and 10 tasting tokens", priceCents: 4000, quantity: 100 },
    ],
  },
  {
    key: "art",
    title: "Weekend Art Market",
    description: "Local painters, prints, pottery and handmade goods.",
    category: "Arts",
    venue: "Pelican Village",
    city: "Bridgetown",
    country: "BB",
    inDays: 9,
    hour: 10,
    hours: 6,
    tiers: [{ key: "entry", name: "Entry", priceCents: 500, quantity: 500 }],
  },
  {
    key: "run",
    title: "Rodney Bay 5K Fun Run",
    description: "Run or walk the boardwalk for a good cause. T-shirt and medal included.",
    category: "Sports",
    venue: "Rodney Bay Boardwalk",
    city: "Gros Islet",
    country: "LC",
    inDays: 20,
    hour: 6,
    hours: 3,
    tiers: [
      { key: "run", name: "Runner", priceCents: 3000, quantity: 300 },
      { key: "walk", name: "Walker", priceCents: 2000, quantity: 300 },
    ],
  },
  {
    key: "jazz",
    title: "Beachfront Jazz Evening",
    description: "A quiet evening of live jazz on the sand. Bring a blanket.",
    category: "Music",
    venue: "Grand Anse Beach",
    city: "St. George's",
    country: "GD",
    inDays: 15,
    hour: 19,
    hours: 3,
    tiers: [{ key: "ga", name: "General", priceCents: 2000, quantity: 200 }],
  },
];

async function seed() {
  await prisma.user.upsert({
    where: { id: ORGANIZER_ID },
    update: {},
    create: {
      id: ORGANIZER_ID,
      clerkId: "demo_clerk_org", // not a real Clerk account: nobody can sign in as this organizer
      name: "LYME Demo Events",
      email: "demo-organizer@lyme.invalid",
      role: "ORGANIZER",
      organizerVerifiedAt: new Date("2026-01-01T00:00:00Z"),
      organizationName: "LYME Demo Events",
      bio: "Sample events so you can try LYME. Tickets are free or paid with a Stripe test card.",
    },
  });

  for (const e of EVENTS) {
    const id = `demo_evt_${e.key}`;
    const startsAt = daysFromNow(e.inDays, e.hour);
    const data = {
      organizerId: ORGANIZER_ID,
      title: e.title,
      description: e.description,
      category: e.category,
      venue: e.venue,
      city: e.city,
      country: e.country,
      startsAt,
      endsAt: plusHours(startsAt, e.hours),
      status: "PUBLISHED" as const,
      deletedAt: null,
      mutedAt: null,
    };
    await prisma.event.upsert({ where: { id }, update: data, create: { id, ...data } });

    for (const t of e.tiers) {
      const tid = `demo_tier_${e.key}_${t.key}`;
      // quantitySold is left alone: real demo purchases count against it
      const tdata = { eventId: id, name: t.name, description: t.description ?? null, priceCents: t.priceCents, quantity: t.quantity };
      await prisma.ticketTier.upsert({ where: { id: tid }, update: tdata, create: { id: tid, ...tdata } });
    }
  }
  console.log(`Demo events ready: ${EVENTS.length} published events from "LYME Demo Events".`);
}

async function remove() {
  const events = await prisma.event.findMany({
    where: { organizerId: ORGANIZER_ID },
    select: { id: true, _count: { select: { orders: true } } },
  });
  let deleted = 0;
  let cancelled = 0;
  for (const e of events) {
    if (e._count.orders === 0) {
      await prisma.event.delete({ where: { id: e.id } }); // tiers cascade
      deleted++;
    } else {
      // Someone bought or reserved tickets: keep the row so their orders still work
      await prisma.event.update({ where: { id: e.id }, data: { status: "CANCELLED", deletedAt: new Date() } });
      cancelled++;
    }
  }
  console.log(`Demo events removed: ${deleted} deleted, ${cancelled} cancelled (they had orders).`);
}

(process.argv.includes("--remove") ? remove() : seed())
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
