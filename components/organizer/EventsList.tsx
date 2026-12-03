"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { BellOffIcon, BroadcastIcon, MoreIcon, PinIcon, SearchIcon, TrashIcon } from "./OrganizerIcons";
import { percent } from "./format";
import DeleteEventDialog from "./DeleteEventDialog";
import type { DeleteEventImpact, DeleteEventResult, EventStatus, OrganizerEventRow, RowActionResult } from "./types";

type Props = {
  organizerName: string;
  events: OrganizerEventRow[];
  createHref?: string;
  /** Rows link to `${basePath}/${id}` (dashboard) and `${basePath}/${id}/edit`. */
  basePath?: string;
  /** Row actions. Pass server actions; a row's menu only shows the actions provided. */
  onSetPinned?: (eventId: string, pinned: boolean) => Promise<RowActionResult>;
  onSetMuted?: (eventId: string, muted: boolean) => Promise<RowActionResult>;
  onGoLive?: (eventId: string) => Promise<RowActionResult>;
  onUndoGoLive?: (eventId: string) => Promise<RowActionResult>;
  loadDeleteImpact?: (eventId: string) => Promise<{ ok: true; impact: DeleteEventImpact } | { ok: false; error: string }>;
  onDelete?: (eventId: string, confirmation: string) => Promise<DeleteEventResult>;
};

type Notice = { kind: "ok" | "error"; text: string };

/** Next to each event's name: red while the event is live, greyed out otherwise. */
function LiveBadge({ live }: { live: boolean }) {
  return (
    <span
      title={live ? "This event is live now" : "Not live"}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wider ${
        live ? "bg-[#E5263B] text-white shadow-[0_0_0_3px_rgba(229,38,59,0.15)]" : "bg-[#F1EFF3] text-[#B3AEB9]"
      }`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 motion-reduce:animate-none" />}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${live ? "bg-white" : "bg-[#C9C4CF]"}`} />
      </span>
      LIVE
      <span className="sr-only">{live ? " now" : " (not live)"}</span>
    </span>
  );
}

/** The "⋯" menu on each row: go live, pin, mute, delete. */
function RowMenu({
  event,
  disabled,
  onGoLive,
  onUndoGoLive,
  onPin,
  onMute,
  onDelete,
}: {
  event: OrganizerEventRow;
  disabled: boolean;
  onGoLive?: () => void;
  onUndoGoLive?: () => void;
  onPin?: () => void;
  onMute?: () => void;
  onDelete?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[13px] font-semibold hover:bg-[#F7F5F1] disabled:opacity-50";
  const pick = (fn?: () => void) => () => {
    setOpen(false);
    fn?.();
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`More actions for ${event.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((x) => !x)}
        className="flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-[#E5E1E8] text-[#211E29] hover:bg-[#F7F5F1] disabled:opacity-50"
      >
        <MoreIcon width={18} height={18} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[48px] z-20 w-52 overflow-hidden rounded-xl border border-[#E5E1E8] bg-white py-1 shadow-lg">
          {onGoLive && event.canGoLive && (
            <button type="button" role="menuitem" className={`${item} text-[#E5263B]`} onClick={pick(onGoLive)}>
              <BroadcastIcon width={16} height={16} /> Go live now
            </button>
          )}
          {onUndoGoLive && event.wentLiveEarly && (
            <button type="button" role="menuitem" className={`${item} text-[#211E29]`} onClick={pick(onUndoGoLive)}>
              <BroadcastIcon width={16} height={16} /> Undo go live
            </button>
          )}
          {onPin && (
            <button type="button" role="menuitem" className={`${item} text-[#211E29]`} onClick={pick(onPin)}>
              <PinIcon width={16} height={16} /> {event.pinned ? "Unpin" : "Pin to top"}
            </button>
          )}
          {onMute && (
            <button type="button" role="menuitem" className={`${item} text-[#211E29]`} onClick={pick(onMute)}>
              <BellOffIcon width={16} height={16} /> {event.muted ? "Unmute" : "Mute (hide from Discover)"}
            </button>
          )}
          {onDelete && (
            <button type="button" role="menuitem" className={`${item} text-[#A53E50]`} onClick={pick(onDelete)}>
              <TrashIcon width={16} height={16} /> Delete event
            </button>
          )}
        </div>
      )}
    </div>
  );
}

type Filter = "ALL" | EventStatus;

const badge: Record<EventStatus, { label: string; cls: string }> = {
  PUBLISHED: { label: "Published", cls: "bg-[#E3F3EB] text-[#23745B]" },
  DRAFT: { label: "Draft", cls: "bg-[#EEE7FF] text-[#713EFF]" },
  CANCELLED: { label: "Cancelled", cls: "bg-[#FBECEF] text-[#A53E50]" },
};

export default function EventsList({
  organizerName,
  events,
  createHref = "/organizer/events/new",
  basePath = "/organizer/events",
  onSetPinned,
  onSetMuted,
  onGoLive,
  onUndoGoLive,
  loadDeleteImpact,
  onDelete,
}: Props) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<OrganizerEventRow | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [, startTransition] = useTransition();

  // Server actions revalidate the page, so the list re-renders with fresh rows when they finish.
  const runRowAction = (eventId: string, action: () => Promise<RowActionResult>, okText: string) =>
    startTransition(async () => {
      setBusyId(eventId);
      setNotice(null);
      try {
        const r = await action();
        setNotice(r.ok ? { kind: "ok", text: okText } : { kind: "error", text: r.error });
      } catch {
        setNotice({ kind: "error", text: "Something went wrong. Please try again." });
      } finally {
        setBusyId(null);
      }
    });

  const counts = useMemo(
    () => ({
      ALL: events.length,
      PUBLISHED: events.filter((e) => e.status === "PUBLISHED").length,
      DRAFT: events.filter((e) => e.status === "DRAFT").length,
      CANCELLED: events.filter((e) => e.status === "CANCELLED").length,
    }),
    [events],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter(
      (e) => (filter === "ALL" || e.status === filter) && (!q || e.title.toLowerCase().includes(q) || e.venueLabel.toLowerCase().includes(q)),
    );
  }, [events, filter, query]);

  const tabs: { key: Filter; label: string }[] = [
    { key: "ALL", label: "All events" },
    { key: "PUBLISHED", label: "Published" },
    { key: "DRAFT", label: "Draft" },
    { key: "CANCELLED", label: "Cancelled" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-7 px-4 py-8 sm:px-8 lg:px-16">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] font-extrabold tracking-wide text-[#713EFF]">ORGANIZER / {organizerName.toUpperCase()}</p>
          <h1 className="text-3xl font-extrabold text-[#211E29] sm:text-4xl">My Events</h1>
          <p className="text-sm text-[#79747F]">Your events, all in one place. Create, edit and manage every detail.</p>
        </div>
        <Link href={createHref} className="flex h-[50px] items-center rounded-xl bg-[#713EFF] px-6 text-sm font-bold text-white hover:bg-[#5F2FE6]">
          Create an event +
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl border border-[#E5E1E8] bg-white px-6 py-5">
        <div className="min-w-[220px] flex-1">
          <p className="text-base font-bold text-[#211E29]">{organizerName}</p>
          <p className="text-[13px] text-[#79747F]">Only events created by your organizer account appear here.</p>
        </div>
        {[
          { n: counts.ALL, label: "Total events", color: "text-[#211E29]" },
          { n: counts.PUBLISHED, label: "Published", color: "text-[#23745B]" },
          { n: counts.DRAFT, label: "Draft", color: "text-[#713EFF]" },
          { n: counts.CANCELLED, label: "Cancelled", color: "text-[#A53E50]" },
        ].map((s) => (
          <div key={s.label} className="w-[100px]">
            <p className={`text-2xl font-extrabold ${s.color}`}>{s.n}</p>
            <p className="text-xs font-medium text-[#79747F]">{s.label}</p>
          </div>
        ))}
      </div>

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-4 rounded-xl border p-4 text-sm ${notice.kind === "error" ? "border-[#F2B8B5] bg-[#FBE9E7] text-[#8C1D18]" : "border-[#BFE3D2] bg-[#E3F3EB] text-[#23745B]"}`}
        >
          <span>{notice.text}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="font-bold">
            ×
          </button>
        </div>
      )}

      {deleting && loadDeleteImpact && onDelete && (
        <DeleteEventDialog
          eventId={deleting.id}
          eventTitle={deleting.title}
          loadImpact={loadDeleteImpact}
          onDelete={onDelete}
          onClose={() => setDeleting(null)}
          onDeleted={(message) => {
            setDeleting(null);
            setNotice({ kind: "ok", text: message });
          }}
        />
      )}

      <div className="rounded-2xl border border-[#E5E1E8] bg-white">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E1E8] px-6 py-5">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              aria-pressed={filter === t.key}
              className={`rounded-lg px-3.5 py-2.5 text-[13px] ${filter === t.key ? "bg-[#EEE7FF] font-bold text-[#713EFF]" : "font-medium text-[#79747F] hover:bg-[#F7F5F1]"}`}
            >
              {t.label} <span className="ml-1">{counts[t.key]}</span>
            </button>
          ))}
          <div className="ml-auto flex h-10 w-full items-center gap-2 rounded-lg border border-[#E5E1E8] px-3.5 focus-within:border-[#713EFF] sm:w-[236px]">
            <SearchIcon width={16} height={16} className="text-[#79747F]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your events…"
              aria-label="Search your events"
              className="w-full bg-transparent text-[13px] text-[#211E29] outline-none placeholder:text-[#79747F]"
            />
          </div>
        </div>

        <div className="hidden grid-cols-[minmax(0,2.1fr)_1.1fr_0.9fr_0.9fr_minmax(0,2fr)] gap-4 border-b border-[#E5E1E8] bg-[#FCFBFD] px-6 py-3.5 text-[11px] font-semibold text-[#79747F] lg:grid">
          <span>EVENT</span>
          <span>DATE &amp; TIME</span>
          <span>STATUS</span>
          <span>TICKETS SOLD</span>
          <span className="text-right">ACTIONS</span>
        </div>

        {visible.length === 0 && (
          <p className="px-6 py-12 text-center text-sm text-[#79747F]">
            {events.length === 0 ? "You haven't created any events yet." : "No events match your filters."}
          </p>
        )}

        {visible.map((e) => {
          const b = badge[e.status];
          const onSale = e.status === "PUBLISHED";
          return (
            <div key={e.id} className="grid gap-4 border-b border-[#E5E1E8] px-6 py-6 lg:grid-cols-[minmax(0,2.1fr)_1.1fr_0.9fr_0.9fr_minmax(0,2fr)] lg:items-center lg:py-[30px]">
              <div className="min-w-0">
                <p className="flex min-w-0 items-center gap-1.5 text-[17px] font-bold text-[#211E29]">
                  {e.pinned && (
                    <span title="Pinned" className="shrink-0 text-[#713EFF]">
                      <PinIcon width={16} height={16} />
                      <span className="sr-only">Pinned: </span>
                    </span>
                  )}
                  <span className="truncate">{e.title}</span>
                  <LiveBadge live={e.live} />
                </p>
                <p className="flex min-w-0 items-center gap-2 text-xs text-[#79747F]">
                  <span className="truncate">{e.venueLabel}</span>
                  {e.muted && (
                    <span title="Hidden from Discover and search" className="flex shrink-0 items-center gap-1 rounded-full bg-[#F1EFF3] px-2 py-0.5 text-[11px] font-bold text-[#5E5966]">
                      <BellOffIcon width={12} height={12} /> Muted
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#211E29]">{e.dateLabel}</p>
                <p className="text-xs text-[#79747F]">{e.timeLabel}</p>
              </div>
              <div>
                <span className={`inline-block rounded-full px-[11px] py-1.5 text-xs font-bold ${b.cls}`}>{b.label}</span>
              </div>
              <div>
                <p className="text-sm font-bold text-[#211E29]">{onSale ? `${e.sold} / ${e.capacity}` : "—"}</p>
                <p className="text-xs text-[#79747F]">
                  {onSale ? `${percent(e.sold, e.capacity)}% of capacity` : e.status === "DRAFT" ? "Not on sale" : "Sales closed"}
                </p>
              </div>
              <div className="flex items-center gap-2.5 lg:justify-end">
                {/* Cancelled events are read-only, so there's nothing to edit */}
                {e.status !== "CANCELLED" && (
                  <Link href={`${basePath}/${e.id}/edit`} className="rounded-lg border border-[#E5E1E8] px-[22px] py-[11px] text-[13px] font-bold text-[#211E29] hover:bg-[#F7F5F1]">
                    Edit
                  </Link>
                )}
                <Link href={`${basePath}/${e.id}`} className="flex h-[42px] items-center justify-center rounded-xl bg-[#EEE7FF] px-5 text-sm font-bold text-[#713EFF] hover:bg-[#E2D6FF] lg:w-40">
                  Open dashboard
                </Link>
                <RowMenu
                  event={e}
                  disabled={busyId === e.id}
                  onGoLive={onGoLive && (() => runRowAction(e.id, () => onGoLive(e.id), `“${e.title}” is live now.`))}
                  onUndoGoLive={onUndoGoLive && (() => runRowAction(e.id, () => onUndoGoLive(e.id), `“${e.title}” is no longer live. It goes live at its start time.`))}
                  onPin={onSetPinned && (() => runRowAction(e.id, () => onSetPinned(e.id, !e.pinned), e.pinned ? `Unpinned “${e.title}”.` : `Pinned “${e.title}” to the top.`))}
                  onMute={
                    onSetMuted &&
                    (() =>
                      runRowAction(
                        e.id,
                        () => onSetMuted(e.id, !e.muted),
                        e.muted ? `“${e.title}” shows in Discover again.` : `Muted “${e.title}”. It's hidden from Discover and search, but its link and tickets still work.`,
                      ))
                  }
                  onDelete={loadDeleteImpact && onDelete ? () => setDeleting(e) : undefined}
                />
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap justify-between gap-2 px-6 py-5 text-xs text-[#79747F]">
          <span>
            {visible.length === events.length ? `Showing all ${events.length} events` : `Showing ${visible.length} of ${events.length} events`}
          </span>
          <span>Created by {organizerName}</span>
        </div>
      </div>
    </div>
  );
}
