import Link from "next/link";
import { getOrganizerAccess } from "@/lib/account/organizer-requests";
import { requestOrganizerAccess } from "@/app/(site)/profile/_actions";
import RoleSwitcher from "@/components/RoleSwitcher";
import SettingsForm from "./SettingsForm";
import { TextField } from "./fields";
import { SettingsSection } from "./SettingsShell";

const day = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

type Props = {
  user: { id: string; email: string; role: string; organizerVerifiedAt: Date | null; organizationName: string | null };
};

/**
 * "Account type" on Profile details: where an attendee asks to become an organizer, sees
 * the request's progress, and (once verified) switches between the two views.
 */
export default async function OrganizerAccess({ user }: Props) {
  const access = await getOrganizerAccess(user);
  const current = user.role === "ORGANIZER" ? "ORGANIZER" : "ATTENDEE";

  return (
    <SettingsSection id="account-type" title="Account type" description="One sign-in holds both roles. Everyone starts as an attendee.">
      <dl className="mb-5 grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
        <dt className="font-semibold text-neutral-800">Viewing as</dt>
        <dd className="text-zinc-700">{current === "ORGANIZER" ? "Organizer" : "Attendee"}</dd>
        <dt className="font-semibold text-neutral-800">Organizer</dt>
        <dd className="text-zinc-700">
          {access.state === "verified"
            ? `Verified on ${day(access.verifiedAt)}`
            : access.state === "pending"
              ? "Request waiting for review"
              : access.state === "rejected"
                ? "Request not approved"
                : "Not requested"}
        </dd>
      </dl>

      {access.state === "verified" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-soft p-5">
          <p className="text-sm text-neutral-800">Switch views any time. Your tickets, badges and events stay with this account.</p>
          <RoleSwitcher current={current} />
        </div>
      )}

      {access.state === "pending" && (
        <div role="status" className="rounded-2xl bg-stone-100 p-5 text-sm leading-6 text-neutral-800">
          <p className="font-bold">Your request for {access.organizationName} is with the LYME team.</p>
          <p className="mt-1 text-zinc-700">
            Sent {day(access.requestedAt)}. We&apos;ll email {user.email} and post in your{" "}
            <Link href="/notifications" className="font-semibold text-brand underline underline-offset-2">
              notifications
            </Link>{" "}
            once it&apos;s reviewed. After approval a role switcher appears at the top of every page.
          </p>
        </div>
      )}

      {(access.state === "none" || access.state === "rejected") && (
        <>
          {access.state === "rejected" && (
            <div className="mb-5 rounded-2xl bg-red-50 p-5 text-sm leading-6 text-red-900">
              <p className="font-bold">Your last request wasn&apos;t approved.</p>
              {access.note && <p className="mt-1">Note from the reviewer: {access.note}</p>}
              <p className="mt-1">You can update your details and send a new request below.</p>
            </div>
          )}
          <h3 className="text-base font-extrabold text-neutral-800">Become an organizer</h3>
          <p className="mt-1 text-sm text-zinc-600">
            Organizers create events and sell tickets. The LYME team verifies every organizer before they can host. Once
            you&apos;re approved you can switch between attendee and organizer with this same email.
          </p>
          <SettingsForm action={requestOrganizerAccess} submitLabel="Send request for verification" className="mt-5 flex flex-col gap-5">
            <TextField
              name="organizationName"
              label="Organizer or organization name"
              hint="The name attendees will see on your events."
              defaultValue={user.organizationName}
              required
              maxLength={100}
              autoComplete="organization"
            />
            <TextField name="website" label="Website or social link" type="url" placeholder="example.com" hint="Helps us confirm who you are." maxLength={200} autoComplete="url" />
            <TextField
              name="eventTypes"
              label="What events will you host?"
              hint="For example: monthly soca fetes at a 200-person venue in Port of Spain."
              multiline
              required
              maxLength={1000}
            />
            <TextField name="message" label="Anything else we should know?" multiline maxLength={1000} />
          </SettingsForm>
        </>
      )}
    </SettingsSection>
  );
}
