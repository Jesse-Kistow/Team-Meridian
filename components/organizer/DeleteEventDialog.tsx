"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { formatMoney } from "./format";
import { TrashIcon } from "./OrganizerIcons";
import type { DeleteEventImpact, DeleteEventResult } from "./types";

type Props = {
  eventId: string;
  eventTitle: string;
  loadImpact: (eventId: string) => Promise<{ ok: true; impact: DeleteEventImpact } | { ok: false; error: string }>;
  onDelete: (eventId: string, confirmation: string) => Promise<DeleteEventResult>;
  onClose: () => void;
  onDeleted: (message: string) => void;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Two-step delete. Step 1 shows what deleting will do (refunds, cancelled tickets).
 * Step 2 asks for a final confirmation; once anyone has paid, the organizer types the event name.
 */
export default function DeleteEventDialog({ eventId, eventTitle, loadImpact, onDelete, onClose, onDeleted }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [impact, setImpact] = useState<DeleteEventImpact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [typed, setTyped] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    dialogRef.current?.showModal();
    let live = true;
    loadImpact(eventId)
      .then((r) => {
        if (!live) return;
        if (r.ok) setImpact(r.impact);
        else setError(r.error);
      })
      .catch(() => live && setError("Couldn't load this event's sales. Please try again."));
    return () => {
      live = false;
    };
  }, [eventId, loadImpact]);

  const hasSales = impact ? impact.paidOrders > 0 || impact.pendingOrders > 0 : false;
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  const typedOk = !hasSales || (norm(typed) !== "" && norm(typed) === norm(impact?.title ?? eventTitle));

  function confirm() {
    startTransition(async () => {
      setError(null);
      const r = await onDelete(eventId, typed);
      if (r.ok) onDeleted(r.message ?? "Event deleted.");
      else setError(r.error);
    });
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(e) => pending && e.preventDefault()}
      aria-labelledby="delete-event-title"
      className="m-auto w-[min(520px,calc(100vw-32px))] rounded-[20px] border border-[#E5E1E8] bg-white p-0 text-[#211E29] backdrop:bg-[#211E29]/40"
    >
      <div className="flex flex-col gap-5 p-6 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FBECEF] text-[#A53E50]">
            <TrashIcon width={18} height={18} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold tracking-wide text-[#A53E50]">STEP {step} OF 2</p>
            <h2 id="delete-event-title" className="text-xl font-extrabold">
              Delete “{eventTitle}”?
            </h2>
          </div>
        </div>

        {!impact && !error && <p className="text-sm text-[#79747F]">Checking ticket sales…</p>}

        {impact && step === 1 && (
          <div className="flex flex-col gap-3 text-sm">
            {impact.paidOrders > 0 ? (
              <>
                <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#F7F5F1] p-4">
                  <div>
                    <p className="text-lg font-extrabold">{impact.ticketsSold}</p>
                    <p className="text-xs text-[#79747F]">Tickets sold</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold">{impact.attendees}</p>
                    <p className="text-xs text-[#79747F]">Attendees</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-[#A53E50]">{formatMoney(impact.refundCents)}</p>
                    <p className="text-xs text-[#79747F]">To refund</p>
                  </div>
                </div>
                <ul className="list-disc space-y-1 pl-5 text-[#211E29]">
                  <li>
                    Every attendee gets a full refund to their original payment method ({plural(impact.paidOrders, "order")}, {formatMoney(impact.refundCents)} total).
                  </li>
                  <li>All {plural(impact.ticketsSold, "ticket")} stop working and attendees are notified.</li>
                  <li>The event comes off sale and disappears from Discover right away.</li>
                </ul>
              </>
            ) : (
              <p>No tickets have been sold for this event, so nobody needs a refund.</p>
            )}
            {impact.pendingOrders > 0 && (
              <p className="text-[#79747F]">
                {plural(impact.pendingOrders, "checkout")} in progress will be cancelled. Anyone who completes payment anyway is refunded automatically.
              </p>
            )}
            <p className="font-semibold">This can&apos;t be undone.</p>
          </div>
        )}

        {impact && step === 2 && (
          <div className="flex flex-col gap-3 text-sm">
            {hasSales ? (
              <>
                <label htmlFor="delete-confirm" className="font-semibold">
                  Type <span className="rounded bg-[#F7F5F1] px-1.5 py-0.5 font-mono">{impact.title}</span> to confirm
                </label>
                <input
                  id="delete-confirm"
                  autoFocus
                  autoComplete="off"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && typedOk && !pending) {
                      e.preventDefault();
                      confirm();
                    }
                  }}
                  className="h-12 w-full rounded-xl border border-[#E5E1E8] px-4 outline-none focus:border-[#A53E50] focus:ring-2 focus:ring-[#A53E50]/20"
                />
              </>
            ) : (
              <p>Are you sure? The event and its ticket tiers will be permanently removed.</p>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl border border-[#F2B8B5] bg-[#FBE9E7] p-3 text-sm text-[#8C1D18]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            disabled={pending}
            onClick={() => (step === 2 ? setStep(1) : dialogRef.current?.close())}
            className="h-11 rounded-xl border border-[#E5E1E8] px-5 text-sm font-bold hover:bg-[#F7F5F1] disabled:opacity-60"
          >
            {step === 2 ? "Back" : "Keep event"}
          </button>
          {step === 1 ? (
            <button
              type="button"
              disabled={!impact}
              onClick={() => {
                setError(null);
                setStep(2);
              }}
              className="h-11 rounded-xl bg-[#A53E50] px-5 text-sm font-bold text-white hover:bg-[#8E3343] disabled:opacity-60"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={!typedOk || pending}
              onClick={confirm}
              className="h-11 rounded-xl bg-[#A53E50] px-5 text-sm font-bold text-white hover:bg-[#8E3343] disabled:opacity-50"
            >
              {pending
                ? impact && impact.paidOrders > 0
                  ? "Refunding…"
                  : "Deleting…"
                : impact && impact.paidOrders > 0
                  ? `Delete and refund ${formatMoney(impact.refundCents)}`
                  : "Delete event"}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
