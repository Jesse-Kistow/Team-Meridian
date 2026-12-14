import SettingsShell from "@/components/settings/SettingsShell";
import HelpContent, { type Faq } from "@/components/settings/HelpPage";

export const metadata = { title: "Help & support" };

const FAQS: Faq[] = [
  {
    question: "Where are my tickets?",
    answer: "Open Tickets in the top bar. Each ticket has a QR code to show at the door. They appear as soon as your payment goes through.",
  },
  {
    question: "How do I check in at an event?",
    answer: "Open the ticket in My Tickets and show its QR code at the door. Turn your screen brightness up. Staff can also find you by name.",
  },
  {
    question: "How do badges work?",
    answer: "You earn badges when you're checked in: for your first event, for buying early, for five events and for VIP tickets. Organizers choose which badges their events award.",
  },
  {
    question: "Can I get a refund?",
    answer: "If an organizer cancels an event, paid orders are refunded to your card automatically. For anything else, contact the organizer or email us below.",
  },
  {
    question: "How do I become an organizer?",
    answer: "Go to Profile details and send a request for verification. Once the LYME team approves it, you can switch between attendee and organizer with the same email.",
  },
];

export default function AttendeeHelpPage() {
  return (
    <SettingsShell eyebrow="ACCOUNT SETTINGS" title="Help & support" description="Answers to common questions about tickets, check-in and badges.">
      <HelpContent
        faqs={FAQS}
        topic="attendee help"
        links={[
          { href: "/my-tickets", label: "My tickets" },
          { href: "/events", label: "Discover events" },
          { href: "/profile/settings/details#account-type", label: "Request organizer access" },
        ]}
      />
    </SettingsShell>
  );
}
