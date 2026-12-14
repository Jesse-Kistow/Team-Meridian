import type { ReactNode } from "react";
import Link from "next/link";

type Props = {
  eyebrow: string;
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
};

/** The frame of every account settings page: a way back, the heading and the content. */
export default function SettingsShell({ eyebrow, title, description, backHref = "/profile", backLabel = "Profile", children }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-6 pb-16 pt-9">
      <nav aria-label="Breadcrumb">
        <Link href={backHref} className="text-sm font-semibold text-zinc-600 hover:text-neutral-800">
          <span aria-hidden="true">← </span>
          {backLabel}
        </Link>
      </nav>
      <header>
        <p className="text-xs font-extrabold tracking-wide text-brand">{eyebrow}</p>
        <h1 className="mt-2.5 text-3xl font-extrabold leading-10 text-neutral-800 sm:text-4xl">{title}</h1>
        <p className="mt-2 text-base text-zinc-600">{description}</p>
      </header>
      {children}
    </div>
  );
}

/** A white card holding one group of settings, with its own heading. */
export function SettingsSection({
  title,
  description,
  id,
  children,
}: {
  title: string;
  description?: string;
  id?: string;
  children: ReactNode;
}) {
  const headingId = `${id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className="rounded-[20px] border border-zinc-200 bg-white p-6 sm:p-7">
      <h2 id={headingId} className="text-xl font-extrabold leading-8 text-neutral-800">
        {title}
      </h2>
      {description && <p className="mt-1 text-sm text-zinc-600">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
