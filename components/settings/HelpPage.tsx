import type { ReactNode } from "react";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/account/support";
import { SettingsSection } from "./SettingsShell";

export type Faq = { question: string; answer: ReactNode };

/** FAQs as native disclosure widgets (keyboard and screen reader friendly), then how to reach us. */
export default function HelpContent({ faqs, topic, links }: { faqs: Faq[]; topic: string; links: { href: string; label: string }[] }) {
  const subject = encodeURIComponent(`LYME support: ${topic}`);
  return (
    <>
      <SettingsSection title="Frequently asked questions">
        <div className="flex flex-col divide-y divide-zinc-200">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg text-sm font-bold text-neutral-800 [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span aria-hidden="true" className="text-lg leading-none text-zinc-600 transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="mt-3 text-sm leading-6 text-zinc-700">{faq.answer}</div>
            </details>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection title="Shortcuts">
        <ul className="flex flex-col gap-2 text-sm">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="font-semibold text-brand underline underline-offset-2">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </SettingsSection>

      <SettingsSection title="Still need help?" description="Email us and a person from the LYME team will reply, usually within one business day.">
        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${subject}`}
          className="inline-flex h-11 items-center rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover"
        >
          Email {SUPPORT_EMAIL}
        </a>
      </SettingsSection>
    </>
  );
}
