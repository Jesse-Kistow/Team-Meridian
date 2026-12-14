import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentDbUser } from "@/lib/current-user";
import { saveNotificationSettings } from "@/app/(site)/profile/_actions";
import SettingsShell, {
  SettingsSection,
} from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { Toggle } from "@/components/settings/fields";

export const metadata = { title: "Notifications" };

async function Notifications() {
  const user = await getCurrentDbUser();
  if (!user) redirect("/sign-in");

  return (
    <SettingsShell
      eyebrow="ACCOUNT SETTINGS"
      title="Notifications"
      description="Choose what LYME tells you about. Notifications show up under the bell at the top of the page."
    >
      <SettingsSection title="Notify me about">
        <SettingsForm action={saveNotificationSettings}>
          <fieldset>
            <legend className="sr-only">Notification types</legend>
            <div className="divide-y divide-zinc-200">
              <Toggle
                name="notifyEventReminders"
                label="Event reminders"
                description="A reminder the day before an event you have tickets for."
                defaultChecked={user.notifyEventReminders}
              />
              <Toggle
                name="notifyBadgeUpdates"
                label="Badge updates"
                description="When you earn a new badge at check-in. You still earn badges with this off."
                defaultChecked={user.notifyBadgeUpdates}
              />
              <Toggle
                name="notifyOrderUpdates"
                label="Ticket purchases"
                description="A confirmation when your tickets are issued. Your tickets always appear in My Tickets."
                defaultChecked={user.notifyOrderUpdates}
              />
            </div>
          </fieldset>
        </SettingsForm>
      </SettingsSection>
      <p className="text-sm text-zinc-600">
        Account messages, like updates on an organizer request or a cancelled
        event, are always sent.{" "}
        <Link
          href="/notifications"
          className="font-semibold text-brand underline underline-offset-2"
        >
          Open your notifications
        </Link>
      </p>
    </SettingsShell>
  );
}

export default function NotificationSettingsPage() {
  return (
    <Suspense
      fallback={
        <p className="px-4 py-12 text-center text-sm text-zinc-600">Loading…</p>
      }
    >
      <Notifications />
    </Suspense>
  );
}
