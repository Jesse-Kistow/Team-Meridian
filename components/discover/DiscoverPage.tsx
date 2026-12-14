import Link from "next/link";
import type { ReactNode } from "react";
import { SearchIcon } from "../organizer/OrganizerIcons";
import { Cover, EventCard, FreeEventCard, PickCard, SpotlightCard } from "./EventCards";
import NearMeToggle from "./NearMeToggle";
import type { CategoryPill, EventCardData, FeaturedEvent } from "./types";
import { countryName } from "@/lib/location/caribbean";
import {
  PRICE_FILTERS,
  TOPICS,
  WHEN_FILTERS,
  discoverHref,
  topicLabel,
  type DiscoverFilters,
} from "@/lib/events/discover";

type Shared = {
  /** Country code when "Events near me" is on, null for all Caribbean events. */
  nearCountry: string | null;
  filters: DiscoverFilters;
  categories: CategoryPill[];
  cities: string[];
  /** Countries that have upcoming events, for the "More filters" picker. */
  countries: { code: string; name: string }[];
};

/** "Trinidad and Tobago" when near me is on, otherwise the whole region. */
const regionLabel = (nearCountry: string | null) => (nearCountry ? countryName(nearCountry) : "The Caribbean");

type HomeProps = Shared & {
  mode: "home";
  featured: FeaturedEvent | null;
  picks: EventCardData[];
  more: EventCardData[];
  free: EventCardData[];
  guideImages: { nightlife: string | null; workshops: string | null };
};

type ResultsProps = Shared & { mode: "results"; results: EventCardData[] };

const ALL_EVENTS = discoverHref({}, { view: "all" });
const THIS_WEEKEND = discoverHref({}, { when: "weekend" });
const FREE_EVENTS = discoverHref({}, { price: "free" });

const TILE_TINTS = ["bg-brand-tint", "bg-[#F9DED1]", "bg-[#FBE7CC]", "bg-[#E6ECDA]", "bg-[#DDE8EF]", "bg-[#F0E7C7]"];

const linkCls = "shrink-0 text-sm font-bold text-brand hover:underline";

function SectionHeader({ title, sub, href, cta, level = 2 }: { title: string; sub?: string; href?: string; cta?: string; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="flex flex-col gap-1.5">
        <H className="text-2xl font-extrabold text-ink sm:text-[30px] sm:leading-[42px]">{title}</H>
        {sub && <p className="text-[15px] text-ink-muted">{sub}</p>}
      </div>
      {href && cta && (
        <Link href={href} className={linkCls}>
          {cta}
        </Link>
      )}
    </div>
  );
}

/** Search box, category pills, quick filters and the "More filters" panel. Shared by both modes. */
function FilterBar({ filters, categories, cities, countries, nearCountry, heading }: Shared & { heading: ReactNode }) {
  const pill = (active: boolean) =>
    `flex h-[42px] items-center whitespace-nowrap rounded-full px-[18px] text-[13px] font-bold transition-colors ${active ? "bg-brand text-white" : "border border-line bg-white text-ink hover:border-brand"}`;
  const quick = (active: boolean) =>
    `flex items-center whitespace-nowrap rounded-xl px-5 py-[13px] text-sm font-bold transition-colors ${active ? "bg-night text-white" : "border border-line bg-white text-ink hover:border-brand"}`;
  const anyCategory = !filters.category && !filters.topic;
  // Clicking an active quick filter turns it off; the others stay
  const toggle = (changes: Partial<DiscoverFilters>, active: boolean) =>
    discoverHref(filters, active ? Object.fromEntries(Object.keys(changes).map((k) => [k, ""])) : changes);
  const moreActive = Boolean(filters.city || filters.country || filters.when === "week");
  const selectCls = "h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink focus:border-brand focus:outline-none";

  return (
    <section id="browse" aria-label="Search and filters" className="flex scroll-mt-6 flex-col gap-[18px]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        {heading}
        <Link href={discoverHref({}, { when: "week", city: filters.city, country: filters.country })} className={linkCls}>
          {filters.city || (filters.country ? countryName(filters.country) : regionLabel(nearCountry))}  ·  This week
        </Link>
      </div>

      <NearMeToggle nearCountry={nearCountry} />

      <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
        <form action="/events" method="get" role="search" className="flex h-[54px] w-full items-center gap-3 rounded-xl border border-line bg-white px-[18px] focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 lg:max-w-[650px] lg:flex-1">
          <SearchIcon className="shrink-0 text-ink-muted" />
          <input name="q" defaultValue={filters.q} placeholder="Artists, events, or a little adventure" aria-label="Search events" className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted" />
          {/* Keep the other filters when searching */}
          {(["category", "topic", "when", "price", "city", "country"] as const).map((k) => filters[k] && <input key={k} type="hidden" name={k} value={filters[k]} />)}
          <button type="submit" aria-label="Search" className="text-brand hover:text-brand-hover">
            <SearchIcon width={18} height={18} />
          </button>
        </form>
        {/* The full category list sits on its own row and scrolls sideways on small screens */}
        <nav aria-label="Categories" className="flex w-full gap-2.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
          <Link href={discoverHref(filters, { category: "", topic: "" })} className={pill(anyCategory)}>
            For you
          </Link>
          {categories.map((c) => (
            <Link key={c.key} href={discoverHref(filters, { category: c.key, topic: "" })} className={pill(filters.category === c.key)}>
              {c.label}
            </Link>
          ))}
          {filters.topic && (
            <Link href={discoverHref(filters, { topic: "" })} className={pill(true)} aria-label={`Remove ${topicLabel(filters.topic)} filter`}>
              {topicLabel(filters.topic)}  ×
            </Link>
          )}
        </nav>
      </div>

      <div className="flex flex-wrap items-start gap-2.5">
        {WHEN_FILTERS.filter((w) => w.key !== "week").map((w) => {
          const active = filters.when === w.key;
          return (
            <Link key={w.key} href={toggle({ when: w.key }, active)} className={quick(active)} aria-pressed={active}>
              {w.label}
            </Link>
          );
        })}
        {PRICE_FILTERS.map((p) => {
          const active = filters.price === p.key;
          return (
            <Link key={p.key} href={toggle({ price: p.key }, active)} className={quick(active)} aria-pressed={active}>
              {p.label}
            </Link>
          );
        })}
        <details className="group w-full sm:w-auto" open={moreActive || undefined}>
          <summary className={`${quick(moreActive)} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            More filters <span className="ml-1.5 group-open:hidden">+</span>
            <span className="ml-1.5 hidden group-open:inline">−</span>
          </summary>
          <form action="/events" method="get" className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4 sm:w-max">
            {filters.q && <input type="hidden" name="q" value={filters.q} />}
            {filters.topic && <input type="hidden" name="topic" value={filters.topic} />}
            <label className="flex flex-col gap-1 text-xs font-bold text-ink-muted">
              When
              <select name="when" defaultValue={filters.when} className={selectCls}>
                <option value="">Any time</option>
                {WHEN_FILTERS.map((w) => (
                  <option key={w.key} value={w.key}>
                    {w.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold text-ink-muted">
              Price
              <select name="price" defaultValue={filters.price} className={selectCls}>
                <option value="">Any price</option>
                {PRICE_FILTERS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            {/* With "Events near me" on, the list is already one country */}
            {!nearCountry && (
              <label className="flex flex-col gap-1 text-xs font-bold text-ink-muted">
                Country
                <select name="country" defaultValue={filters.country} className={selectCls}>
                  <option value="">All countries</option>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex flex-col gap-1 text-xs font-bold text-ink-muted">
              City
              <select name="city" defaultValue={filters.city} className={selectCls}>
                <option value="">Any city</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold text-ink-muted">
              Category
              <select name="category" defaultValue={filters.category} className={selectCls}>
                <option value="">Any category</option>
                {categories.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="h-11 rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover">
              Apply
            </button>
          </form>
        </details>
      </div>
    </section>
  );
}

function Hero({ featured, nearCountry }: { featured: FeaturedEvent | null; nearCountry: string | null }) {
  return (
    <section className="grid overflow-hidden rounded-[28px] bg-night lg:min-h-[520px] lg:grid-cols-2">
      <div className="flex flex-col justify-between gap-10 px-6 py-10 sm:px-12 sm:py-11">
        <div className="flex flex-col gap-[18px]">
          <p className="text-[11px] font-bold tracking-wide text-accent-bright">GOOD PLANS START HERE  /  {regionLabel(nearCountry).toUpperCase()}</p>
          <h1 className="text-5xl font-extrabold leading-[1.03] text-white sm:text-[64px]">
            Find your
            <br />
            next thing.
          </h1>
          <p className="max-w-md text-[17px] leading-snug text-night-text">
            Big fetes. Small discoveries. Islands full of stories. Make one of them yours.
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link href={THIS_WEEKEND} className="rounded-xl bg-accent-bright px-5 py-[13px] text-sm font-bold text-ink hover:bg-accent">
            Explore this weekend  ↗
          </Link>
          <a href="#browse" className="rounded-xl bg-night-raised px-5 py-[13px] text-sm font-bold text-white hover:bg-night-line">
            Just browsing  ↓
          </a>
        </div>
        <p className="text-[10px] font-bold tracking-wide text-accent-bright">YOUR ISLAND. YOUR PEOPLE. YOUR NEXT GREAT STORY.</p>
      </div>
      <div className="relative flex min-h-[280px] items-end p-6 sm:p-[30px]">
        {featured?.imageUrl ? (
          <Cover url={featured.imageUrl} className="absolute inset-0 h-full w-full" />
        ) : (
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,#EE9D29_0%,#386631_40%,#1B2E18_80%)]" />
        )}
        <Link
          href={discoverHref({}, { topic: "nightlife" })}
          className="relative flex flex-col gap-1.5 rounded-2xl bg-night px-5 py-4 text-white transition-colors hover:bg-night-raised"
        >
          <span className="text-[11px] font-bold text-accent-bright">THE ISLANDS, AFTER FIVE</span>
          <span className="text-xl font-bold">Good company. Better views.  ↗</span>
        </Link>
      </div>
    </section>
  );
}

function TopicTiles() {
  return (
    <section id="interests" className="flex scroll-mt-6 flex-col gap-6">
      <h2 className="text-[28px] font-extrabold text-ink">Follow your curiosity.</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {TOPICS.map((t, i) => (
          <Link
            key={t.key}
            href={discoverHref({}, { topic: t.key })}
            className={`group flex flex-col gap-3.5 rounded-2xl px-[18px] py-[22px] transition-transform hover:-translate-y-0.5 ${TILE_TINTS[i % TILE_TINTS.length]}`}
          >
            <span className="flex justify-between text-[11px] font-bold text-brand">
              {String(i + 1).padStart(2, "0")}
              <span aria-hidden>↗</span>
            </span>
            <span className="text-lg font-bold text-ink">{t.label}</span>
            <span className="text-xs text-ink">{t.blurb}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function GuideCard({ dark, eyebrow, title, body, cta, href, image }: { dark?: boolean; eyebrow: string; title: string; body: string; cta: string; href: string; image: string | null }) {
  const text = dark ? "text-white" : "text-ink";
  return (
    <Link href={href} className={`group flex min-h-[320px] overflow-hidden rounded-[22px] ${dark ? "bg-night" : "bg-brand-soft"}`}>
      <div className={`flex flex-1 flex-col justify-between gap-6 p-7 ${text}`}>
        <div className="flex flex-col gap-3">
          <p className="text-[10px] font-bold tracking-wide">{eyebrow}</p>
          <p className="text-[28px] font-extrabold leading-tight">{title}</p>
          <p className="text-sm">{body}</p>
        </div>
        <span className="text-xs font-bold group-hover:underline">{cta}  ↗</span>
      </div>
      <Cover url={image} className="hidden w-[38%] max-w-[260px] shrink-0 sm:block" />
    </Link>
  );
}

function InterestsCta() {
  return (
    <section className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-brand-tint p-6 sm:p-10 lg:flex-row lg:items-center">
      <div className="flex max-w-[750px] flex-col gap-3">
        <p className="text-[11px] font-bold tracking-wide text-brand">A LITTLE MORE YOU</p>
        <h2 className="text-3xl font-extrabold text-ink sm:text-[34px]">Good taste deserves great plans.</h2>
        <p className="text-[15px] text-ink">Pick what you love. Save what catches your eye. Find more of your kind of thing.</p>
      </div>
      <div className="flex flex-col gap-3">
        <a href="#interests" className="rounded-xl bg-brand px-[22px] py-[15px] text-sm font-bold text-white hover:bg-brand-hover">
          Choose your interests  ↗
        </a>
        <p className="text-[11px] text-ink-muted">Music  ·  Culture  ·  Food  ·  And more</p>
      </div>
    </section>
  );
}

function Home({ featured, picks, more, free, guideImages, ...shared }: HomeProps) {
  const noEvents = !featured;
  return (
    <>
      <Hero featured={featured} nearCountry={shared.nearCountry} />
      <FilterBar {...shared} heading={<h2 className="text-[26px] font-extrabold text-ink">What are you in the mood for?</h2>} />
      <TopicTiles />

      {noEvents ? (
        <p className="rounded-2xl border border-line bg-white px-6 py-14 text-center text-sm text-ink-muted">{shared.nearCountry
            ? `No upcoming events in ${countryName(shared.nearCountry)} yet. Switch to All events to see the rest of the Caribbean.`
            : "No upcoming events yet. Published events show up here."}</p>
      ) : (
        <>
          <section className="flex flex-col gap-6">
            <SectionHeader title="In the spotlight" sub="One unforgettable night. A few unexpected discoveries." href={ALL_EVENTS} cta="See all events  ↗" />
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <SpotlightCard event={featured} />
              {picks.length > 0 && (
                <div className="flex flex-col gap-[18px]">
                  <div className="flex items-start justify-between">
                    <h3 className="text-[23px] font-extrabold text-ink">Worth going out for</h3>
                    <Link href={ALL_EVENTS} className="text-[13px] font-bold text-brand hover:underline">
                      See all ↗
                    </Link>
                  </div>
                  {picks.map((e) => (
                    <PickCard key={e.id} event={e} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {more.length > 0 && (
            <section className="flex flex-col gap-6">
              <SectionHeader title="Your next “you had to be there.”" sub="A few more reasons to close your laptop and head out." href={ALL_EVENTS} cta="Browse all events  ↗" />
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {more.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <section className="flex flex-col gap-6">
        <SectionHeader title="A weekend, well spent." sub="Less planning. More living. Start with a little inspiration." href={THIS_WEEKEND} cta="Plan your weekend  ↗" />
        <div className="grid gap-6 lg:grid-cols-2">
          <GuideCard
            dark
            eyebrow="AFTER DARK"
            title="For the night owls."
            body="Intimate jazz bars, late sets, and nights worth staying up for."
            cta="Find your after-hours"
            href={discoverHref({}, { topic: "nightlife" })}
            image={guideImages.nightlife}
          />
          <GuideCard
            eyebrow="SLOW SATURDAYS"
            title="Make room to make."
            body="Hands in clay. Coffee with friends. A slower kind of Saturday."
            cta="Find your creative side"
            href={discoverHref({}, { topic: "workshops" })}
            image={guideImages.workshops}
          />
        </div>
      </section>

      {free.length > 0 && (
        <section className="flex flex-col gap-6">
          <SectionHeader title="Great plans. Zero spend." sub="The best part of your weekend doesn’t have to cost a thing." href={FREE_EVENTS} cta="More free events  ↗" />
          <div className="grid gap-5 md:grid-cols-3">
            {free.map((e, i) => (
              <FreeEventCard key={e.id} event={e} index={i} />
            ))}
          </div>
        </section>
      )}

      <InterestsCta />
    </>
  );
}

function Results({ results, ...shared }: ResultsProps) {
  const { filters } = shared;
  const active = [
    filters.q && `“${filters.q}”`,
    shared.categories.find((c) => c.key === filters.category)?.label ?? (filters.category || ""),
    topicLabel(filters.topic),
    WHEN_FILTERS.find((w) => w.key === filters.when)?.label,
    PRICE_FILTERS.find((p) => p.key === filters.price)?.label,
    filters.city,
    filters.country && countryName(filters.country),
  ].filter(Boolean);
  const count = `${results.length}${results.length === 50 ? "+" : ""} ${results.length === 1 ? "event" : "events"}`;

  return (
    <>
      <FilterBar
        {...shared}
        heading={
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] font-extrabold tracking-wide text-brand">
              <Link href="/events" className="hover:underline">DISCOVER</Link>  /  {active.length ? "RESULTS" : "ALL EVENTS"}
            </p>
            <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">{active.length ? active.join(" · ") : shared.nearCountry ? `Every upcoming event in ${countryName(shared.nearCountry)}` : "Every upcoming event in the Caribbean"}</h1>
          </div>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">{count}</p>
        {active.length > 0 && (
          <Link href="/events" className={linkCls}>
            Clear filters
          </Link>
        )}
      </div>
      {results.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white px-6 py-14 text-center text-sm text-ink-muted">
          {shared.nearCountry ? `Nothing in ${countryName(shared.nearCountry)} matches those filters yet. ` : "Nothing matches those filters yet. "}
          <Link href={ALL_EVENTS} className="font-bold text-brand hover:underline">
            See all events
          </Link>
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
    </>
  );
}

export default function DiscoverPage(props: HomeProps | ResultsProps) {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-12 px-4 pb-16 pt-6 sm:px-8 lg:gap-16 lg:px-16">
      {props.mode === "home" ? <Home {...props} /> : <Results {...props} />}
    </div>
  );
}
