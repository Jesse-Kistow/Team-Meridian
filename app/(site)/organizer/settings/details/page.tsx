import { saveOrganizerDetails } from "../_actions";
import OrganizerSettingsPage from "../OrganizerSettingsPage";
import { SettingsSection } from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { TextField } from "@/components/settings/fields";
import ManageAccountButton from "@/components/settings/ManageAccountButton";
import OrganizerAccess from "@/components/settings/OrganizerAccess";

export const metadata = { title: "Organizer details" };

export default function OrganizerDetailsPage() {
  return (
    <OrganizerSettingsPage
      title="Organizer details"
      description="Your name, account role and the public profile attendees see on your event pages."
      render={(organizer) => (
        <>
          <SettingsSection title="Public profile" description="Shown in the “Brought to you by” box on every event page.">
            <SettingsForm action={saveOrganizerDetails} reloadUser>
              <TextField name="name" label="Your name" defaultValue={organizer.name} required maxLength={80} autoComplete="name" />
              <TextField
                name="organizationName"
                label="Organizer name"
                hint="Attendees see this instead of your own name. Leave it empty to use your name."
                defaultValue={organizer.organizationName}
                maxLength={100}
                autoComplete="organization"
              />
              <TextField name="bio" label="About" hint="One or two sentences about you and your events (up to 500 characters)." defaultValue={organizer.bio} multiline maxLength={500} />
              <TextField name="website" label="Website" type="url" placeholder="example.com" defaultValue={organizer.website} maxLength={200} autoComplete="url" />
              <TextField
                name="publicContactEmail"
                label="Public contact email"
                type="email"
                hint="Only shown on event pages if you turn it on in Notifications & privacy."
                defaultValue={organizer.publicContactEmail}
                maxLength={254}
                autoComplete="email"
              />
            </SettingsForm>
          </SettingsSection>

          <SettingsSection title="Sign-in and email" description="You sign in with this email in both views.">
            <p className="mb-4 text-sm text-neutral-800">
              <span className="font-semibold">Email:</span> {organizer.email}
            </p>
            <ManageAccountButton />
          </SettingsSection>

          <OrganizerAccess user={organizer} />
        </>
      )}
    />
  );
}
