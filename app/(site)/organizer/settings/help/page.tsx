import SettingsShell from "@/components/settings/SettingsShell";
import HelpContent, { type Faq } from "@/components/settings/HelpPage";

export const metadata = { title: "Help & support" };

const FAQS: Faq[] = [
  {
    question: "How do I create and publish an event?",
    answer: "Open My Events and choose Create event. Add the details and at least one ticket tier, then publish. Drafts are only visible to you.",
  },
  {
    question: "How does door check-in work?",
    answer: "Open an event and choose Door check-in. Scan each ticket's QR code with your camera, or search by name, email or ticket code. Add staff under Team & permissions so others can scan too.",
  },
  {
    question: "When do I get paid?",
    answer: "Payouts & billing shows your sales. Automatic bank payouts aren't available yet, so email us to arrange a payout.",
  },
  {
    question: "What happens if I cancel or delete an event?",
    answer: "Ticket sales stop right away and every paid order is refunded in full to the buyer's card. Buyers get a notification.",
  },
  {
    question: "How do I switch back to my attendee view?",
    answer: "Use the Attendee / Organizer switch at the top of the page or on your profile. It's the same account and email, so your tickets and events stay put.",
  },
];

export default function OrganizerHelpPage() {
  return (
    <SettingsShell eyebrow="ORGANIZER SETTINGS" title="Help & support" description="Get help with hosting and ticket sales.">
      <HelpContent
        faqs={FAQS}
        topic="organizer help"
        links={[
          { href: "/organizer/events", label: "My events" },
          { href: "/organizer/events/new", label: "Create an event" },
          { href: "/organizer/settings/team", label: "Add check-in staff" },
        ]}
      />
    </SettingsShell>
  );
}
