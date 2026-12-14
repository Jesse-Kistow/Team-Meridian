import Link from "next/link";
import { saveOrganizerNotifications } from "../_actions";
import OrganizerSettingsPage from "../OrganizerSettingsPage";
import { SettingsSection } from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { Toggle } from "@/components/settings/fields";

export const metadata = { title: "Notifications & privacy" };

export default function OrganizerNotificationsPage() {
  return (
    <OrganizerSettingsPage
      title="Notifications & privacy"
      description="Sales alerts, and what attendees can see about you."
      render={(organizer) => (
        <SettingsSection title="Your preferences">
          <SettingsForm action={saveOrganizerNotifications}>
            <fieldset>
              <legend className="text-sm font-extrabold text-neutral-800">
                Notifications
              </legend>
              <div className="divide-y divide-zinc-200">
                <Toggle
                  name="notifySalesAlerts"
                  label="Sales alerts"
                  description="A notification each time someone buys tickets to one of your events."
                  defaultChecked={organizer.notifySalesAlerts}
                />
                <Toggle
                  name="notifyEventReminders"
                  label="Event reminders"
                  description="A reminder the day before events you have tickets for (from your attendee view)."
                  defaultChecked={organizer.notifyEventReminders}
                />
              </div>
            </fieldset>
            <fieldset className="mt-4">
              <legend className="text-sm font-extrabold text-neutral-800">
                Visibility and sharing
              </legend>
              <div className="divide-y divide-zinc-200">
                <Toggle
                  name="showContactOnEvents"
                  label="Show my contact email on event pages"
                  description={
                    organizer.publicContactEmail ? (
                      <>Attendees will see {organizer.publicContactEmail}.</>
                    ) : (
                      <>
                        Add a public contact email in{" "}
                        <Link
                          href="/organizer/settings/details"
                          className="font-semibold text-brand underline underline-offset-2"
                        >
                          Organizer details
                        </Link>{" "}
                        first.
                      </>
                    )
                  }
                  defaultChecked={organizer.showContactOnEvents}
                />
              </div>
            </fieldset>
            <p className="text-xs leading-5 text-zinc-600">
              Your name or organizer name, “Verified organizer”, your About text
              and website always show on your published events. Drafts are never
              public.
            </p>
          </SettingsForm>
        </SettingsSection>
      )}
    />
  );
}
