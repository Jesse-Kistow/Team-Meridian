// Sends email through Resend. Without RESEND_API_KEY (local dev, CI) it logs the email and
// carries on, so nothing that sends mail ever fails because email isn't set up.
import "server-only";
import { Resend } from "resend";

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// Resend's shared test sender only delivers to the Resend account owner's own address.
// Set RESEND_FROM_EMAIL to an address on a domain verified in Resend to email anyone.
const FROM = process.env.RESEND_FROM_EMAIL ?? "LYME <onboarding@resend.dev>";

let client: Resend | null = null;

export type Email = { to: string | string[]; subject: string; text: string; html?: string; replyTo?: string };

/** Returns true if Resend accepted the email. Never throws. */
export async function sendEmail(email: Email): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`[email] RESEND_API_KEY is not set; not sending "${email.subject}" to ${[email.to].flat().join(", ")}`);
    return false;
  }
  client ??= new Resend(key);
  try {
    const { error } = await client.emails.send({
      from: FROM,
      to: email.to,
      subject: email.subject,
      text: email.text,
      html: email.html,
      replyTo: email.replyTo,
    });
    if (error) {
      console.error(`[email] Resend refused "${email.subject}": ${error.message}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`[email] Couldn't send "${email.subject}"`, error);
    return false;
  }
}

/** Escapes text for use inside an HTML email. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
