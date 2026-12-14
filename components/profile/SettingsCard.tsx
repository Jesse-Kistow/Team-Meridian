import Link from "next/link";
import { ChevronRightIcon } from "@/components/icons";

export type SettingsItem = {
  title: string;
  description: string;
  href: string;
};

/** The "Account settings" list on the profile: one link per settings page. */
export default function SettingsCard({ items }: { items: SettingsItem[] }) {
  return (
    <section aria-labelledby="account-settings-heading" className="rounded-[20px] border border-zinc-200 bg-white p-7">
      <h2 id="account-settings-heading" className="text-xl font-extrabold leading-8 text-neutral-800">
        Account settings
      </h2>
      <ul className="mt-1 flex flex-col">
        {items.map((item, index) => (
          <li key={item.href} className={index > 0 ? "border-t border-zinc-200" : ""}>
            <Link href={item.href} className="group flex w-full items-center gap-3 rounded-lg py-4">
              <span className="flex-1 text-left">
                <span className="block text-sm font-bold leading-5 text-neutral-800 group-hover:text-brand">{item.title}</span>
                <span className="mt-1 block text-xs leading-4 text-zinc-600">{item.description}</span>
              </span>
              <ChevronRightIcon className="size-4 text-zinc-600" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
