import type { ReactNode } from "react";
import { initialsOf } from "@/lib/initials";

type ProfileHeaderProps = {
  eyebrow: string;
  name: string;
  tagline: string;
  accountLabel: string;
  /** Shown beside the heading, e.g. the role switcher. */
  actions?: ReactNode;
};

export default function ProfileHeader({ eyebrow, name, tagline, accountLabel, actions }: ProfileHeaderProps) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold text-brand">{eyebrow}</p>
          <h1 className="mt-2.5 text-4xl font-extrabold leading-10 text-neutral-800">{name}</h1>
        </div>
        {actions}
      </div>

      <div className="flex items-center gap-5 rounded-[20px] border border-zinc-200 bg-white p-6">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-soft text-base font-bold tracking-tight text-brand">
          {initialsOf(name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-2xl font-extrabold leading-8 text-neutral-800">{name}</p>
          <p className="mt-1.5 text-sm text-zinc-600">{tagline}</p>
        </div>
        <span className="shrink-0 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand">
          {accountLabel}
        </span>
      </div>
    </>
  );
}