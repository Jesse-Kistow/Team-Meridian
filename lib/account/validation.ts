// Input checks for the account settings forms. The browser can send anything, so every
// server action runs its input through these. Pure, so they can be tested.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string; field?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Trims and collapses whitespace. Empty becomes null. */
export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text ? text.slice(0, max) : null;
}

/** Like cleanText, but keeps line breaks (for longer descriptions). */
export function cleanParagraphs(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text ? text.slice(0, max) : null;
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

/** Accepts "example.com" or a full http(s) URL. Returns the URL with a scheme, or null. */
export function normalizeWebsite(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw || raw.length > 200) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** An optional field: empty is fine (null), anything else must be valid. */
function optional<T>(raw: unknown, parse: (v: unknown) => T | null): { ok: true; value: T | null } | { ok: false } {
  if (typeof raw !== "string" || raw.trim() === "") return { ok: true, value: null };
  const value = parse(raw);
  return value === null ? { ok: false } : { ok: true, value };
}

export type OrganizerRequestInput = {
  organizationName: string;
  website: string | null;
  eventTypes: string;
  message: string | null;
};

export function parseOrganizerRequest(input: Record<string, unknown>): Parsed<OrganizerRequestInput> {
  const organizationName = cleanText(input.organizationName, 100);
  if (!organizationName || organizationName.length < 2) {
    return { ok: false, field: "organizationName", error: "Enter the name you host events under (2 to 100 characters)." };
  }
  const website = optional(input.website, normalizeWebsite);
  if (!website.ok) return { ok: false, field: "website", error: "Enter a website or social link like example.com." };
  const eventTypes = cleanParagraphs(input.eventTypes, 1000);
  if (!eventTypes || eventTypes.length < 10) {
    return { ok: false, field: "eventTypes", error: "Tell us about the events you plan to host (at least 10 characters)." };
  }
  const message = cleanParagraphs(input.message, 1000);
  return { ok: true, value: { organizationName, website: website.value, eventTypes, message } };
}

export type OrganizerDetailsInput = {
  organizationName: string | null;
  bio: string | null;
  website: string | null;
  publicContactEmail: string | null;
};

export function parseOrganizerDetails(input: Record<string, unknown>): Parsed<OrganizerDetailsInput> {
  const organizationName = cleanText(input.organizationName, 100);
  if (organizationName && organizationName.length < 2) {
    return { ok: false, field: "organizationName", error: "Organization name must be at least 2 characters." };
  }
  const bio = cleanParagraphs(input.bio, 500);
  const website = optional(input.website, normalizeWebsite);
  if (!website.ok) return { ok: false, field: "website", error: "Enter a website like example.com." };
  const publicContactEmail = optional(input.publicContactEmail, normalizeEmail);
  if (!publicContactEmail.ok) return { ok: false, field: "publicContactEmail", error: "Enter a valid email address." };
  return {
    ok: true,
    value: { organizationName, bio, website: website.value, publicContactEmail: publicContactEmail.value },
  };
}

export type PayoutDetailsInput = {
  payoutLegalName: string | null;
  billingEmail: string | null;
  payoutCountry: string | null;
};

export function parsePayoutDetails(input: Record<string, unknown>): Parsed<PayoutDetailsInput> {
  const payoutLegalName = cleanText(input.payoutLegalName, 120);
  if (payoutLegalName && payoutLegalName.length < 2) {
    return { ok: false, field: "payoutLegalName", error: "Legal name must be at least 2 characters." };
  }
  const billingEmail = optional(input.billingEmail, normalizeEmail);
  if (!billingEmail.ok) return { ok: false, field: "billingEmail", error: "Enter a valid billing email address." };
  const payoutCountry = cleanText(input.payoutCountry, 60);
  return { ok: true, value: { payoutLegalName, billingEmail: billingEmail.value, payoutCountry } };
}

/** A checkbox in a submitted form: present ("on") means checked. */
export function checkbox(value: unknown): boolean {
  return value === "on" || value === "true" || value === true;
}
