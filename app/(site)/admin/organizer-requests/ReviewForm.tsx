"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FormState } from "@/lib/account/form-state";
import { reviewRequest } from "./_actions";

/** Approve or decline one organizer request, with an optional note to the requester. */
export default function ReviewForm({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [state, setState] = useState<FormState | null>(null);
  const [pending, startTransition] = useTransition();
  const noteId = `note-${id}`;

  function decide(decision: "APPROVED" | "REJECTED") {
    const data = new FormData();
    data.set("id", id);
    data.set("decision", decision);
    data.set("note", noteRef.current?.value ?? "");
    startTransition(async () => {
      const result = await reviewRequest(data).catch((): FormState => ({ ok: false, error: "Couldn't save. Try again." }));
      setState(result);
      if (result.ok) router.refresh();
    });
  }

  return (
    <div className="mt-5 flex flex-col gap-3 border-t border-zinc-200 pt-5">
      <label htmlFor={noteId} className="text-sm font-semibold text-neutral-800">
        Note to {name} <span className="font-normal text-zinc-600">(optional, included in the email)</span>
      </label>
      <textarea
        id={noteId}
        ref={noteRef}
        rows={2}
        maxLength={500}
        className="w-full rounded-xl border border-zinc-500 bg-white px-4 py-3 text-sm"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => decide("APPROVED")}
          className="h-11 rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover disabled:opacity-70"
        >
          Approve<span className="sr-only"> {name}</span>
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => decide("REJECTED")}
          className="h-11 rounded-xl border-2 border-red-700 px-5 text-sm font-bold text-red-800 hover:bg-red-50 disabled:opacity-70"
        >
          Decline<span className="sr-only"> {name}</span>
        </button>
        <p role="status" className="text-sm font-semibold text-brand">
          {pending ? "Saving…" : state?.ok ? state.message : ""}
        </p>
      </div>
      <div role="alert" className="empty:hidden">
        {state && !state.ok ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p> : null}
      </div>
    </div>
  );
}
