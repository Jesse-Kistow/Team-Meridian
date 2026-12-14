import type { ReactNode } from "react";
import { saveBadgeRewards } from "../_actions";
import OrganizerSettingsPage from "../OrganizerSettingsPage";
import { SettingsSection } from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { Toggle } from "@/components/settings/fields";
import { BADGES, EARLY_BIRD_DAYS, type BadgeKey } from "@/lib/badges/rules";

export const metadata = { title: "Event badge rewards" };

const HOW: Record<BadgeKey, ReactNode> = {
  "first-event":
    "Awarded when someone is checked in to their first LYME event.",
  "early-bird": `Awarded at check-in when the ticket was bought more than ${EARLY_BIRD_DAYS} days before the event.`,
  "five-events":
    "Awarded when someone is checked in to their fifth LYME event.",
  vip: "Awarded at check-in for tickets from a tier with “VIP” in its name.",
};

export default function BadgeRewardsPage() {
  return (
    <OrganizerSettingsPage
      title="Event badge rewards"
      description="Choose which badges attendees can earn when they're checked in at your events."
      render={(organizer) => {
        const disabled = new Set(organizer.disabledBadgeKeys);
        return (
          <SettingsSection
            title="Badges at your events"
            description="Changes apply to check-ins from now on. Badges people already earned stay theirs."
          >
            <SettingsForm action={saveBadgeRewards} submitLabel="Save badges">
              <fieldset>
                <legend className="sr-only">Badges attendees can earn</legend>
                <div className="divide-y divide-zinc-200">
                  {BADGES.map((badge) => (
                    <Toggle
                      key={badge.key}
                      name={`badge-${badge.key}`}
                      label={badge.name}
                      description={HOW[badge.key]}
                      defaultChecked={!disabled.has(badge.key)}
                    />
                  ))}
                </div>
              </fieldset>
            </SettingsForm>
          </SettingsSection>
        );
      }}
    />
  );
}
