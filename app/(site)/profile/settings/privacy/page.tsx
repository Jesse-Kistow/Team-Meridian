import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentDbUser } from "@/lib/current-user";
import { savePrivacySettings } from "@/app/(site)/profile/_actions";
import { SUPPORT_EMAIL } from "@/lib/account/support";
import SettingsShell, { SettingsSection } from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { Toggle } from "@/components/settings/fields";
import ManageAccountButton from "@/components/settings/ManageAccountButton";

export const metadata = { title: "Privacy" };

async function Privacy() {
  const user = await getCurrentDbUser();
  if (!user) redirect("/sign-in");

  return (
    <SettingsShell eyebrow="ACCOUNT SETTINGS" title="Privacy" description="What others can see about you, and your data.">
      <SettingsSection title="What organizers see">
        <p className="text-sm leading-6 text-zinc-700">
          When you buy tickets, that event&apos;s organizer and their door staff can see your name, email and ticket type so they can
          check you in. Nobody else can see your tickets, orders or badges. Other attendees never see you.
        </p>
      </SettingsSection>

      <SettingsSection title="Sharing">
        <SettingsForm action={savePrivacySettings}>
          <Toggle
            name="allowOrganizerMarketing"
            label="Organizers may contact me about future events"
            description="Lets organizers of events you've bought tickets for email you about their other events. Off by default."
            defaultChecked={user.allowOrganizerMarketing}
          />
        </SettingsForm>
      </SettingsSection>

      <SettingsSection title="Your data" description="Download everything LYME stores about your account as a JSON file: profile, settings, orders, tickets, badges and notifications.">
        <a
          href="/api/account/export"
          download
          className="inline-flex h-11 items-center rounded-xl border-2 border-brand px-5 text-sm font-bold text-brand hover:bg-brand-soft"
        >
          Download my data
        </a>
      </SettingsSection>

      <SettingsSection title="Security and account deletion">
        <p className="mb-4 text-sm leading-6 text-zinc-700">
          See where you&apos;re signed in and sign out other devices from your account window. To delete your account and its data, email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Delete my LYME account")}`} className="font-semibold text-brand underline underline-offset-2">
            {SUPPORT_EMAIL}
          </a>{" "}
          from {user.email}.
        </p>
        <ManageAccountButton label="Manage sign-in and devices" />
      </SettingsSection>
    </SettingsShell>
  );
}

export default function PrivacyPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-zinc-600">Loading…</p>}>
      <Privacy />
    </Suspense>
  );
}
