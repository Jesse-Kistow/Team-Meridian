"use client";

import { useState } from "react";
import Link from "next/link";
import LiveBadge from "../LiveBadge";
import type { PastTicket, UpcomingTicket } from "./types";

type Props = {
  upcoming: UpcomingTicket[]; // soonest first
  past: PastTicket[]; // most recent first
  initialTab?: "upcoming" | "past";
  discoverHref?: string;
  helpHref?: string;
};

const outcomeStyle: Record<PastTicket["outcome"], { label: string; cls: string }> = {
  ATTENDED: { label: "Attended", cls: "bg-[#F2F4EF] text-ink-muted" },
  MISSED: { label: "Not used", cls: "bg-[#FBF3E3] text-[#8A5A00]" },
  CANCELLED: { label: "Cancelled", cls: "bg-[#FBECEF] text-[#A53E50]" },
};

export default function MyTickets({ upcoming, past, initialTab = "upcoming", discoverHref = "/events", helpHref = "mailto:support@example.com" }: Props) {
  const [tab, setTab] = useState<"upcoming" | "past">(initialTab);

  const tabBtn = (key: "upcoming" | "past", label: string, count: number) => {
    const active = tab === key;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => setTab(key)}
        className={`flex items-center gap-2.5 rounded-xl px-[18px] py-[11px] text-sm ${active ? "bg-brand-soft font-bold text-brand" : "font-medium text-ink-muted hover:bg-[#F7F5F1]"}`}
      >
        {label}
        <span className={`rounded-full px-[7px] py-px text-[11px] font-bold ${active ? "bg-brand text-white" : "bg-[#EAE6E0] text-ink-muted"}`}>{count}</span>
      </button>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-7 px-4 py-10 sm:px-8 lg:px-16">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-bold tracking-wide text-brand">YOUR PLANS, ALL IN ONE PLACE</p>
          <h1 className="text-4xl font-extrabold text-ink sm:text-[44px] sm:leading-[52px]">My tickets</h1>
          <p className="text-base text-ink-muted">Good nights ahead. Great memories behind you.</p>
        </div>
        <Link href={discoverHref} className="rounded-xl border border-line bg-white px-5 py-[13px] text-sm font-bold text-ink hover:bg-[#F7F5F1]">
          Discover events ↗
        </Link>
      </div>

      <div role="tablist" className="flex gap-2 border-b border-line pb-[18px]">
        {tabBtn("upcoming", "Upcoming", upcoming.length)}
        {tabBtn("past", "Past", past.length)}
      </div>

      {tab === "upcoming" ? (
        <>
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <p className="text-sm font-bold text-ink">
                {upcoming.length} upcoming {upcoming.length === 1 ? "event" : "events"}
              </p>
              <p className="text-[13px] text-ink-muted">Soonest first</p>
            </div>

            {upcoming.length === 0 && (
              <div className="rounded-[20px] border border-line bg-white px-6 py-14 text-center">
                <p className="text-lg font-extrabold text-ink">No upcoming tickets yet</p>
                <p className="mt-1 text-sm text-ink-muted">When you buy tickets, they&apos;ll show up here with your QR code.</p>
                <Link href={discoverHref} className="mt-5 inline-flex h-[46px] items-center rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-hover">
                  Explore events ↗
                </Link>
              </div>
            )}

            {upcoming.map((t) => (
              <article key={t.id} className="flex flex-col gap-[22px] rounded-[20px] border border-line bg-white px-6 pb-5 pt-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-[26px]">
                  {t.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.imageUrl} alt="" className="h-[158px] w-full shrink-0 rounded-xl object-cover sm:w-60" />
                  ) : (
                    <div className="h-[158px] w-full shrink-0 rounded-xl bg-gradient-to-br from-brand-soft to-accent-soft sm:w-60" />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-[5px] text-[11px] font-bold ${t.status === "CONFIRMED" ? "bg-[#EAF5EE] text-[#26704B]" : "bg-[#FBECEF] text-[#A53E50]"}`}>{t.status}</span>
                      <LiveBadge live={t.live} className="py-[5px] text-[11px]" />
                    </div>
                    <h2 className="break-words text-[28px] font-extrabold leading-tight text-ink">{t.eventTitle}</h2>
                    <p className="text-[15px] font-medium text-ink">{t.dateLabel}</p>
                    <p className="text-sm text-ink-muted">{t.locationLabel}</p>
                  </div>
                  <div className="flex flex-col items-center gap-2.5">
                    {t.status === "CONFIRMED" ? (
                      <>
                        <Link href={t.href} className="rounded-xl bg-brand px-9 py-3.5 text-sm font-bold text-white hover:bg-brand-hover">
                          View ticket →
                        </Link>
                        <p className="text-xs text-ink-muted">Your QR code is ready</p>
                      </>
                    ) : (
                      <p className="text-xs text-ink-muted">This ticket was cancelled</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-[18px] text-[13px] text-ink-muted">
                  <p>
                    {t.ticketCount} {t.ticketCount === 1 ? "ticket" : "tickets"} · {t.tierName} · {t.holderName}
                  </p>
                  <p className="font-medium">Ticket {t.ticketCode}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="flex flex-col gap-[18px]">
            <h2 className="text-[17px] font-bold text-ink">Before you go</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white px-6 py-[22px]">
                <p className="text-base font-bold text-ink">Your ticket, ready at the door</p>
                <p className="text-[13px] text-ink-muted">Open your ticket to find your QR code and add it to your wallet.</p>
                {upcoming[0] && upcoming[0].status === "CONFIRMED" && (
                  <Link href={upcoming[0].href} className="text-[13px] font-bold text-brand hover:underline">
                    View ticket →
                  </Link>
                )}
              </div>
              <div className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white px-6 py-[22px]">
                <p className="text-base font-bold text-ink">A little help with your plans?</p>
                <p className="text-[13px] text-ink-muted">For ticket questions or event updates, we&apos;re here to help.</p>
                <a href={helpHref} className="text-[13px] font-bold text-brand hover:underline">
                  Help &amp; support ↗
                </a>
              </div>
            </div>

            <div className="flex flex-col items-start gap-6 rounded-[20px] bg-brand-soft p-7 md:flex-row md:items-center md:gap-8">
              <div className="hidden h-[116px] w-[156px] shrink-0 rounded-xl bg-gradient-to-br from-accent-bright to-brand md:block" aria-hidden />
              <div className="flex flex-1 flex-col gap-1.5">
                <p className="text-[11px] font-bold text-brand">KEEP THE GOOD PLANS COMING</p>
                <p className="text-2xl font-extrabold text-ink">Your next thing is out there.</p>
                <p className="text-sm text-ink-muted">Live music, art, and a little adventure. Find what moves you.</p>
              </div>
              <Link href={discoverHref} className="rounded-xl bg-brand px-[22px] py-3.5 text-sm font-bold text-white hover:bg-brand-hover">
                Explore events ↗
              </Link>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between pb-1">
              <p className="text-sm font-bold text-ink">
                {past.length} past {past.length === 1 ? "event" : "events"}
              </p>
              <p className="text-[13px] text-ink-muted">Most recent first</p>
            </div>

            {past.length === 0 && <p className="rounded-2xl border border-line bg-white px-6 py-12 text-center text-sm text-ink-muted">Events you&apos;ve attended will appear here.</p>}

            {past.map((p) => {
              const o = outcomeStyle[p.outcome];
              return (
                <div key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-line bg-white px-6 py-5">
                  <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-[#F4F1EC]">
                    <span className="text-[10px] font-bold text-ink-muted">{p.month}</span>
                    <span className="text-[25px] font-extrabold leading-[30px] text-ink">{p.day}</span>
                  </div>
                  <div className="min-w-[160px] flex-1">
                    <p className="text-[19px] font-bold text-ink">{p.title}</p>
                    <p className="text-[13px] text-ink-muted">{p.locationLabel}</p>
                  </div>
                  <div className="w-[190px]">
                    <p className="text-[13px] font-medium text-ink">{p.dateLabel}</p>
                    <p className="text-xs text-ink-muted">{p.timeLabel}</p>
                  </div>
                  <div className="w-[116px]">
                    <span className={`inline-block rounded-full px-2.5 py-[5px] text-[11px] font-bold ${o.cls}`}>{o.label}</span>
                  </div>
                  <Link href={p.href} className="w-[110px] text-[13px] font-bold text-brand hover:underline">
                    View details →
                  </Link>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-between gap-2 pt-2 text-[13px]">
            <p className="text-ink-muted">Good nights, kept in one place. Your past tickets stay here.</p>
            <a href={helpHref} className="font-bold text-brand hover:underline">
              Need help with a ticket? ↗
            </a>
          </div>
        </>
      )}
    </div>
  );
}
