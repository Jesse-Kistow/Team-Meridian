import { prisma } from "@/lib/prisma";
import { addTeamMember, removeTeamMember } from "../_actions";
import OrganizerSettingsPage from "../OrganizerSettingsPage";
import { SettingsSection } from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { TextField } from "@/components/settings/fields";

export const metadata = { title: "Team & permissions" };

export default function TeamPage() {
  return (
    <OrganizerSettingsPage
      title="Team & permissions"
      description="Add check-in staff so other people can scan tickets at your events' doors."
      render={async (organizer) => {
        const members = await prisma.teamMember.findMany({ where: { organizerId: organizer.id }, orderBy: { createdAt: "asc" } });
        return (
          <>
            <SettingsSection title="What each role can do">
              <dl className="grid gap-3 text-sm sm:grid-cols-[9rem_1fr]">
                <dt className="font-bold text-neutral-800">Owner (you)</dt>
                <dd className="text-zinc-700">Everything: create and edit events, see sales, payouts and settings, and run check-in.</dd>
                <dt className="font-bold text-neutral-800">Check-in staff</dt>
                <dd className="text-zinc-700">
                  Scan tickets and search attendees at the door of your published events, from <span className="font-semibold">Door staff</span> on their profile. They
                  can&apos;t see sales or change anything. They sign in to LYME with the email you add here.
                </dd>
              </dl>
            </SettingsSection>

            <SettingsSection title="Add check-in staff">
              <SettingsForm action={addTeamMember} submitLabel="Add to team" resetOnSuccess>
                <TextField name="email" label="Email" type="email" hint="The email they sign in to LYME with." required maxLength={254} autoComplete="off" />
                <TextField name="name" label="Name" maxLength={80} autoComplete="off" />
              </SettingsForm>
            </SettingsSection>

            <SettingsSection title={`Your team (${members.length})`}>
              {members.length === 0 ? (
                <p className="text-sm text-zinc-600">Nobody yet. Only you can check people in.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-zinc-200">
                  {members.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-neutral-800">{m.name ?? m.email}</p>
                        <p className="truncate text-xs text-zinc-600">
                          {m.name ? `${m.email} · ` : ""}Check-in staff
                        </p>
                      </div>
                      <SettingsForm
                        action={removeTeamMember}
                        submitLabel={
                          <>
                            Remove<span className="sr-only"> {m.name ?? m.email} from your team</span>
                          </>
                        }
                        className="flex flex-col items-end gap-1"
                      >
                        <input type="hidden" name="id" value={m.id} />
                      </SettingsForm>
                    </li>
                  ))}
                </ul>
              )}
            </SettingsSection>
          </>
        );
      }}
    />
  );
}
