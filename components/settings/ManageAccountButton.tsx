"use client";

import { useClerk } from "@clerk/nextjs";

/** Opens Clerk's account window, where email, password, Google sign-in and sessions live. */
export default function ManageAccountButton({ label = "Manage email, password and sign-in" }: { label?: string }) {
  const { openUserProfile } = useClerk();
  return (
    <button
      type="button"
      onClick={() => openUserProfile()}
      aria-haspopup="dialog"
      className="h-11 rounded-xl border-2 border-brand px-5 text-sm font-bold text-brand hover:bg-brand-soft"
    >
      {label}
    </button>
  );
}
