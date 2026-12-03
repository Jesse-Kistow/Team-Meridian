import Link from "next/link";
import LiveBadge from "../LiveBadge";
import ShareButton from "../event/ShareButton";
import { formatMoney } from "../organizer/format";
import type { EventCardData, FeaturedEvent } from "./types";

export const eventHref = (id: string) => `/events/${id}`;

export const fromPrice = (c: number | null) => (c == null ? "Tickets coming soon" : c === 0 ? "Free" : `From ${formatMoney(c)}`);

/** Event photo, or a soft brand gradient when the organizer hasn't added one. */
export function Cover({ url, className = "" }: { url: string | null; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" className={`${className} object-cover`} /> : <div aria-hidden className={`${className} bg-gradient-to-br from-[#EEE7FF] via-[#C9B5FF] to-[#8F67FF]`} />;
}

const priceCls = (c: number | null) => (c === 0 ? "text-[#346245]" : "text-[#211E29]");

/** Big dark card that leads "In the spotlight". */
export function SpotlightCard({ event }: { event: FeaturedEvent }) {
  return (
    <article className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-3xl bg-[#251A3D] p-6 text-white sm:p-[34px] lg:min-h-[640px]">
      {event.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={event.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#160C2B]/0 to-[#160C2B]/95" />
      {/* The whole card is clickable; the share button sits above this link */}
      <Link href={eventHref(event.id)} aria-label={`Explore ${event.title}`} className="absolute inset-0 z-[1]" />
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#EEE7FF] px-3 py-[7px] text-[11px] font-bold uppercase text-[#713EFF]">{event.tag ?? event.category ?? "Up next"}</span>
          <LiveBadge live={Boolean(event.live)} className="py-[7px] text-[11px]" />
        </div>
        <ShareButton
          title={event.title}
          path={eventHref(event.id)}
          label=""
          className="flex size-[42px] items-center justify-center rounded-full bg-white text-[#211E29] hover:text-[#713EFF]"
        />
      </div>
      <div className="pointer-events-none relative z-[2] flex flex-col gap-3.5">
        <p className="text-xs font-bold uppercase">
          {event.dateLabel} · {event.locationLabel}
        </p>
        <h3 className="text-4xl font-black uppercase leading-none break-words sm:text-[62px]">{event.title}</h3>
        {event.tagline && <p className="text-lg">{event.tagline}</p>}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xl font-bold">{fromPrice(event.fromPriceCents)}</p>
          <span className="flex h-[50px] items-center rounded-xl bg-[#713EFF] px-7 text-sm font-bold">Explore event →</span>
        </div>
      </div>
    </article>
  );
}

/** Wide card in the "Worth going out for" column. */
export function PickCard({ event }: { event: EventCardData }) {
  return (
    <Link href={eventHref(event.id)} className="group overflow-hidden rounded-[20px] border border-[#E5E1E8] bg-white transition-shadow hover:shadow-md">
      <Cover url={event.imageUrl} className="h-48 w-full rounded-[20px]" />
      <div className="flex flex-col gap-2 p-[22px]">
        <p className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase text-[#713EFF]">
          <LiveBadge live={Boolean(event.live)} />
          {event.dateLabel}
        </p>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[21px] font-extrabold text-[#211E29]">{event.title}</h3>
          <span aria-hidden className="text-[#211E29] group-hover:text-[#713EFF]">↗</span>
        </div>
        <p className="text-[13px] text-[#79747F]">
          {event.locationLabel} · {fromPrice(event.fromPriceCents)}
        </p>
      </div>
    </Link>
  );
}

/** Grid card with a share chip over the photo. */
export function EventCard({ event }: { event: EventCardData }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[18px] border border-[#E5E1E8] bg-white transition-shadow hover:shadow-md">
      <div className="relative h-[216px]">
        <Cover url={event.imageUrl} className="absolute inset-0 h-full w-full" />
        <ShareButton
          title={event.title}
          path={eventHref(event.id)}
          className="absolute left-3.5 top-3.5 z-10 flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-[7px] text-[11px] font-bold text-[#211E29] hover:text-[#713EFF] [&_svg]:size-3.5"
        />
        <LiveBadge live={Boolean(event.live)} className="absolute right-3.5 top-3.5 z-10 py-[7px] text-[11px]" />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-5 py-[22px]">
        <p className="text-[10px] font-bold uppercase text-[#713EFF]">{event.dateLabel}</p>
        <h3 className="text-[19px] font-bold leading-snug text-[#211E29]">
          <Link href={eventHref(event.id)} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        <p className="text-xs text-[#79747F]">{[event.locationLabel, event.category].filter(Boolean).join(" · ")}</p>
        <div className="mt-auto flex items-center justify-between pt-1">
          <p className={`text-sm font-bold ${priceCls(event.fromPriceCents)}`}>{fromPrice(event.fromPriceCents)}</p>
          <span className="text-xs font-bold text-[#713EFF] group-hover:underline">Explore ↗</span>
        </div>
      </div>
    </article>
  );
}

const FREE_TINTS = ["bg-[#EAE0FF]", "bg-[#DFE8DF]", "bg-[#F0E7C7]"];

/** Calendar-style card in "Great plans. Zero spend." */
export function FreeEventCard({ event, index }: { event: EventCardData; index: number }) {
  const d = event.dateBlock;
  return (
    <Link href={eventHref(event.id)} className={`group flex flex-col gap-[22px] rounded-[18px] p-[26px] ${FREE_TINTS[index % FREE_TINTS.length]}`}>
      <div className="flex items-start justify-between">
        {d ? (
          <div className="flex items-center gap-2.5 text-[#211E29]">
            <span className="text-[34px] font-extrabold leading-none">{d.day}</span>
            <span className="text-[10px] font-bold leading-[14px]">
              {d.weekday}
              <br />
              {d.month}
            </span>
          </div>
        ) : (
          <span className="text-[11px] font-bold text-[#211E29]">{event.dateLabel}</span>
        )}
        <span className="flex items-center gap-2 text-[10px] font-bold text-[#346245]">
          <LiveBadge live={Boolean(event.live)} />
          FREE ENTRY
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {event.category && <p className="text-[10px] font-bold uppercase text-[#713EFF]">{event.category}</p>}
        <h3 className="text-[22px] font-bold leading-snug text-[#211E29]">{event.title}</h3>
        <p className="text-[13px] text-[#211E29]">{[event.locationLabel, d?.timeRange].filter(Boolean).join("  ·  ")}</p>
      </div>
      <span className="text-[13px] font-bold text-[#713EFF] group-hover:underline">Discover event ↗</span>
    </Link>
  );
}
