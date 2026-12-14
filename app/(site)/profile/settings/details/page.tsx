import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentDbUser } from "@/lib/current-user";
import { saveProfileDetails } from "@/app/(site)/profile/_actions";
import SettingsShell, { SettingsSection } from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { TextField } from "@/components/settings/fields";
import ManageAccountButton from "@/components/settings/ManageAccountButton";
import OrganizerAccess from "@/components/settings/OrganizerAccess";

export const metadata = { title: "Profile details" };

async function Details() {
  const user = await getCurrentDbUser();
  if (!user) redirect("/sign-in");

  return (
    <SettingsShell eyebrow="ACCOUNT SETTINGS" title="Profile details" description="Your name, sign-in and account type.">
      <SettingsSection title="Your name" description="Shown on your tickets and to organizers at the door.">
        <SettingsForm action={saveProfileDetails} reloadUser>
          <TextField name="name" label="Full name" defaultValue={user.name} required maxLength={80} autoComplete="name" />
        </SettingsForm>
      </SettingsSection>

      <SettingsSection title="Sign-in and email" description="You sign in with this email. Change it, your password or connected Google account here.">
        <p className="mb-4 text-sm text-neutral-800">
          <span className="font-semibold">Email:</span> {user.email}
        </p>
        <ManageAccountButton />
      </SettingsSection>

      <OrganizerAccess user={user} />
    </SettingsShell>
  );
}

export default function ProfileDetailsPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-zinc-600">Loading…</p>}>
      <Details />
    </Suspense>
  );
}
