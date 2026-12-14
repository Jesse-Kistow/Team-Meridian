"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { switchRole } from "@/app/(site)/profile/_actions";

type Role = "ATTENDEE" | "ORGANIZER";

const OPTIONS: { role: Role; label: string }[] = [
  { role: "ATTENDEE", label: "Attendee" },
  { role: "ORGANIZER", label: "Organizer" },
];

/**
 * Switches a verified organizer between the attendee and organizer views of the same account.
 * Two toggle buttons (aria-pressed) in a labelled group; the server checks verification again.
 */
export default function RoleSwitcher({ current, compact = false }: { current: Role; compact?: boolean }) {
  const router = useRouter();
  const { user } = useUser();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [target, setTarget] = useState<Role | null>(null);

  function choose(role: Role) {
    if (role === current || pending) return;
    setError(null);
    setTarget(role);
    startTransition(async () => {
      const result = await switchRole(role).catch(() => ({ ok: false as const, error: "Couldn't switch. Try again." }));
      if (!result.ok) {
        setError(result.error);
        setTarget(null);
        return;
      }
      await user?.reload(); // the navbar and the middleware read the role from the session
      router.push(result.href);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div role="group" aria-label="Switch account view" className="flex rounded-xl border border-zinc-500 bg-white p-0.5">
        {compact && <span className="sr-only">Viewing as {current === "ORGANIZER" ? "organizer" : "attendee"}.</span>}
        {OPTIONS.map(({ role, label }) => {
          const active = role === current;
          return (
            <button
              key={role}
              type="button"
              aria-pressed={active}
              disabled={pending}
              onClick={() => choose(role)}
              className={`rounded-[10px] px-3 py-1.5 text-xs font-bold transition-colors ${
                active ? "bg-brand text-white" : "text-zinc-700 hover:bg-stone-200"
              } disabled:cursor-wait`}
            >
              {pending && target === role ? "Switching…" : label}
            </button>
          );
        })}
      </div>
      <p role="alert" className="text-xs text-red-800 empty:hidden">
        {error ?? ""}
      </p>
    </div>
  );
}
