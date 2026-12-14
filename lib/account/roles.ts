// Who may act as an organizer, and who reviews organizer requests. Pure, so it can be tested.

export type AppRole = "ATTENDEE" | "ORGANIZER";

/** Organizer requests go to these addresses unless ADMIN_EMAILS (comma-separated) says otherwise. */
export const DEFAULT_ADMIN_EMAILS = ["jessekistow@gmail.com"];

export function adminEmails(raw: string | undefined = process.env.ADMIN_EMAILS): string[] {
  const list = (raw ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? list : DEFAULT_ADMIN_EMAILS;
}

export function isAdminEmail(email: string | null | undefined, admins: string[] = adminEmails()): boolean {
  return Boolean(email) && admins.includes(email!.trim().toLowerCase());
}

/**
 * The role a user really has right now. Anyone can ask for ORGANIZER (it comes from Clerk
 * metadata or the browser), but only a verified organizer gets it; everyone else is an attendee.
 */
export function resolveRole(requested: unknown, organizerVerified: boolean): AppRole {
  return requested === "ORGANIZER" && organizerVerified ? "ORGANIZER" : "ATTENDEE";
}

/** Where to land after switching to a role. */
export function homeFor(role: AppRole): string {
  return role === "ORGANIZER" ? "/organizer/events" : "/events";
}
