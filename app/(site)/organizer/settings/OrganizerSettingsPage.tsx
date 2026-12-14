import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentOrganizer } from "@/lib/events/organizer-data";
import SettingsShell from "@/components/settings/SettingsShell";

type Organizer = NonNullable<Awaited<ReturnType<typeof getCurrentOrganizer>>>;

type Props = {
  title: string;
  description: string;
  render: (organizer: Organizer) => ReactNode | Promise<ReactNode>;
};

/**
 * An organizer settings page. The middleware already sends non-organizers away; this checks
 * again against the database (verified organizer, acting as one) before rendering anything.
 */
export default function OrganizerSettingsPage({ title, description, render }: Props) {
  return (
    <SettingsShell eyebrow="ORGANIZER SETTINGS" title={title} description={description}>
      <Suspense fallback={<p className="text-sm text-zinc-600">Loading…</p>}>
        <Guarded render={render} />
      </Suspense>
    </SettingsShell>
  );
}

async function Guarded({ render }: Pick<Props, "render">) {
  const organizer = await getCurrentOrganizer();
  if (!organizer) redirect("/profile");
  return <>{await render(organizer)}</>;
}
