"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import type { FormState } from "@/lib/account/form-state";

type Props = {
  action: (formData: FormData) => Promise<FormState>;
  children?: ReactNode;
  submitLabel?: ReactNode;
  /** Reload the Clerk user after saving (when the name changes, so the navbar updates). */
  reloadUser?: boolean;
  /** Clear the inputs after a successful save (for "add" forms). */
  resetOnSuccess?: boolean;
  className?: string;
};

/**
 * A settings form that saves with a server action. Success is announced politely
 * (role="status"); an error is announced at once (role="alert"), and the field it is
 * about gets aria-invalid, is linked to the message and receives focus.
 */
export default function SettingsForm({ action, children, submitLabel = "Save changes", reloadUser, resetOnSuccess, className }: Props) {
  const router = useRouter();
  const { user } = useUser();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<FormState | null>(null);
  const [pending, startTransition] = useTransition();
  const errorId = useId();

  // Point the error at its field
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    form.querySelectorAll("[aria-invalid]").forEach((el) => {
      el.removeAttribute("aria-invalid");
      const describedBy = (el.getAttribute("aria-describedby") ?? "").replace(errorId, "").trim();
      if (describedBy) el.setAttribute("aria-describedby", describedBy);
      else el.removeAttribute("aria-describedby");
    });
    if (state && !state.ok && state.field) {
      const field = form.elements.namedItem(state.field);
      if (field instanceof HTMLElement) {
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", `${field.getAttribute("aria-describedby") ?? ""} ${errorId}`.trim());
        field.focus();
      }
    }
  }, [state, errorId]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      let result: FormState;
      try {
        result = await action(data);
      } catch {
        result = { ok: false, error: "Couldn't save. Check your connection and try again." };
      }
      if (result.ok) {
        if (reloadUser) await user?.reload();
        if (resetOnSuccess) form.reset();
        router.refresh();
      }
      setState(result);
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className={className ?? "flex flex-col gap-5"}>
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-hover disabled:opacity-70"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        <p role="status" className="text-sm font-semibold text-brand">
          {state?.ok ? state.message : ""}
        </p>
      </div>
      <div role="alert" id={errorId} className="empty:hidden">
        {state && !state.ok ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p> : null}
      </div>
    </form>
  );
}
