import Link from "next/link";
import { CalendarIcon, PinIcon } from "./EventIcons";
import ShareButton from "./ShareButton";
import LiveBadge from "../LiveBadge";
import { formatMoney, initials } from "../organizer/format";

type Props = {
  event: {
    id: string;
    title: string;
    category: string; // shown as the pill, e.g. "Music + Culture"
    tagline?: string | null;
    headline?: string | null; // optional heading above the description
    description: string;
    imageUrl: string | null;
    dateLabel: string; // "Friday, October 23, 2026"
    timeLabel: string; // "7:00 PM – 12:00 AM"
    doorsLabel?: string | null; // "Doors at 6:30 PM"
    venue: string;
    address?: string | null; // falls back to the city
    ageRestriction?: string | null; // "21+"
    live?: boolean; // happening right now: show the red LIVE badge
  };
  organizer: {
    name: string;
    verified?: boolean;
    eventCount?: number;
    bio?: string | null;
    website?: string | null;
    contactEmail?: string | null;
  };
  /** Lowest tier price in cents, or null if no tiers. */
  fromPriceCents: number | null;
  /** True when every tier is sold out. */
  soldOut?: boolean;
  backHref?: string;
  backLabel?: string;
  /** Where "Get tickets" goes. Defaults to the checkout route. */
  ticketsHref?: string;
};

const card = "rounded-[20px] border border-line bg-white p-6 sm:p-7";

export default function EventDetail({ event, organizer, fromPriceCents, soldOut = false, backHref = "/events", backLabel = "Discover", ticketsHref }: Props) {
  const href = ticketsHref ?? `/events/${event.id}/checkout`;
  const canBuy = fromPriceCents !== null && !soldOut;

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-7 px-4 py-8 sm:px-8 lg:px-16">
      <div className="flex items-center justify-between gap-4">
        <Link href={backHref} className="text-[13px] text-ink-muted hover:text-ink">
          ← {backLabel} / {event.title}
        </Link>
        <ShareButton title={event.title} />
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-[26px]">
          {event.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.imageUrl} alt="" className="h-[260px] w-full rounded-[20px] object-cover sm:h-[420px]" />
          ) : (
            <div className="h-[260px] w-full rounded-[20px] bg-gradient-to-br from-brand-soft to-accent-soft sm:h-[420px]" />
          )}

          <div className="flex flex-col items-start gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-soft px-3 py-[7px] text-[11px] font-bold uppercase text-brand">{event.category}</span>
              <LiveBadge live={Boolean(event.live)} className="py-[7px] text-[11px]" />
            </div>
            <h1 className="break-words text-4xl font-black uppercase leading-none text-ink sm:text-6xl">{event.title}</h1>
            {event.tagline && <p className="text-lg text-ink-muted">{event.tagline}</p>}
          </div>

          <hr className="border-line" />

          <div className="flex flex-col gap-2.5">
            {event.headline && <h2 className="text-2xl font-extrabold text-ink">{event.headline}</h2>}
            <p className="whitespace-pre-line text-base leading-relaxed text-ink-muted">{event.description}</p>
          </div>
        </div>

        <aside className="flex flex-col gap-6">
          <section className={`${card} flex flex-col gap-[22px]`}>
            <h2 className="text-[22px] font-extrabold text-ink">{event.title}</h2>

            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <CalendarIcon />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{event.dateLabel}</p>
                <p className="text-xs text-ink-muted">
                  {event.timeLabel}
                  {event.doorsLabel ? ` · ${event.doorsLabel}` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <PinIcon />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{event.venue}</p>
                {event.address && <p className="text-xs text-ink-muted">{event.address}</p>}
              </div>
            </div>

            {event.ageRestriction && (
              <>
                <hr className="border-line" />
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-ink-muted">Age restriction</span>
                  <span className="rounded-full bg-[#EFECE7] px-3 py-[7px] text-[11px] font-bold text-ink-muted">{event.ageRestriction}</span>
                </div>
              </>
            )}

            <hr className="border-line" />
            <div className="flex flex-col gap-4">
              <p className="text-[13px] text-ink-muted">{soldOut ? "Status" : "Tickets from"}</p>
              <p className="text-4xl font-extrabold text-ink sm:text-[44px]">
                {fromPriceCents === null ? "Coming soon" : soldOut ? "Sold out" : fromPriceCents === 0 ? "Free" : formatMoney(fromPriceCents)}
              </p>
              {canBuy ? (
                <Link href={href} className="flex h-[50px] items-center justify-center rounded-xl bg-brand text-sm font-bold text-white hover:bg-brand-hover">
                  Get tickets →
                </Link>
              ) : (
                <span aria-disabled className="flex h-[50px] items-center justify-center rounded-xl bg-line text-sm font-bold text-ink-muted">
                  {soldOut ? "Sold out" : "Tickets not on sale yet"}
                </span>
              )}
            </div>
          </section>

          <section className={`${card} flex flex-col gap-[22px]`}>
            <p className="text-xs uppercase text-ink-muted">Brought to you by</p>
            <div className="flex items-center gap-3.5">
              <span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-brand-soft text-base font-bold text-brand">{initials(organizer.name)}</span>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-extrabold text-ink">{organizer.name}</p>
                <p className="text-xs text-ink-muted">
                  {[organizer.verified ? "Verified organizer" : null, organizer.eventCount != null ? `${organizer.eventCount} events` : null].filter(Boolean).join(" · ") || "Organizer"}
                </p>
              </div>
            </div>
            {organizer.bio && <p className="whitespace-pre-line text-sm leading-6 text-ink">{organizer.bio}</p>}
            {(organizer.website || organizer.contactEmail) && (
              <ul className="flex flex-col gap-1.5 text-sm">
                {organizer.website && (
                  <li>
                    <a href={organizer.website} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-brand underline underline-offset-2">
                      {organizer.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                      <span className="sr-only"> (organizer website, opens in a new tab)</span>
                    </a>
                  </li>
                )}
                {organizer.contactEmail && (
                  <li>
                    <a href={`mailto:${organizer.contactEmail}`} className="font-semibold text-brand underline underline-offset-2">
                      <span className="sr-only">Email the organizer: </span>
                      {organizer.contactEmail}
                    </a>
                  </li>
                )}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
