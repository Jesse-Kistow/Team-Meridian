"use server";

import { revalidatePath } from "next/cache";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getCurrentDbUser } from "@/lib/current-user";
import type { FormState } from "@/lib/account/form-state";
import { homeFor, type AppRole } from "@/lib/account/roles";
import { submitOrganizerRequest } from "@/lib/account/organizer-requests";
import { checkbox, cleanText, parseOrganizerRequest } from "@/lib/account/validation";

const SIGNED_OUT: FormState = { ok: false, error: "You need to be signed in." };

/** Saves the display name in Clerk (the source of truth for names) and in the database. */
export async function saveName(name: unknown): Promise<FormState> {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) return SIGNED_OUT;

  const trimmed = cleanText(name, 200) ?? "";
  if (trimmed.length < 2 || trimmed.length > 80) {
    return { ok: false, field: "name", error: "Name must be 2 to 80 characters." };
  }
  const [firstName, ...rest] = trimmed.split(" ");
  try {
    const client = await clerkClient();
    await client.users.updateUser(userId, { firstName, lastName: rest.join(" ") });
    await prisma.user.updateMany({ where: { clerkId: userId }, data: { name: trimmed } });
  } catch {
    return { ok: false, error: "Couldn't save your name. Try again." };
  }
  revalidatePath("/profile", "layout");
  return { ok: true, message: "Name saved." };
}

export async function saveProfileDetails(formData: FormData): Promise<FormState> {
  return saveName(formData.get("name"));
}

export async function saveNotificationSettings(formData: FormData): Promise<FormState> {
  const me = await getCurrentDbUser();
  if (!me) return SIGNED_OUT;
  await prisma.user.update({
    where: { id: me.id },
    data: {
      notifyEventReminders: checkbox(formData.get("notifyEventReminders")),
      notifyBadgeUpdates: checkbox(formData.get("notifyBadgeUpdates")),
      notifyOrderUpdates: checkbox(formData.get("notifyOrderUpdates")),
    },
  });
  revalidatePath("/profile/settings/notifications");
  return { ok: true, message: "Notification settings saved." };
}

export async function savePrivacySettings(formData: FormData): Promise<FormState> {
  const me = await getCurrentDbUser();
  if (!me) return SIGNED_OUT;
  await prisma.user.update({
    where: { id: me.id },
    data: { allowOrganizerMarketing: checkbox(formData.get("allowOrganizerMarketing")) },
  });
  revalidatePath("/profile/settings/privacy");
  return { ok: true, message: "Privacy settings saved." };
}

/** Sends a request to become an organizer to the admins. */
export async function requestOrganizerAccess(formData: FormData): Promise<FormState> {
  const me = await getCurrentDbUser();
  if (!me) return SIGNED_OUT;
  const parsed = parseOrganizerRequest(Object.fromEntries(formData));
  if (!parsed.ok) return parsed;
  const result = await submitOrganizerRequest(me, parsed.value);
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/profile", "layout");
  return { ok: true, message: "Request sent. We'll email you once it's reviewed." };
}

/**
 * Switches between the attendee and organizer views of the same account. Only a verified
 * organizer may switch to ORGANIZER: the database is checked here, never the browser.
 */
export async function switchRole(role: unknown): Promise<{ ok: true; href: string } | { ok: false; error: string }> {
  const me = await getCurrentDbUser();
  if (!me) return { ok: false, error: "You need to be signed in." };
  if (role !== "ATTENDEE" && role !== "ORGANIZER") return { ok: false, error: "Unknown account type." };
  if (role === "ORGANIZER" && !me.organizerVerifiedAt) {
    return { ok: false, error: "Your account needs to be verified before you can switch to organizer." };
  }
  const next: AppRole = role;
  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(me.clerkId, {
      publicMetadata: { role: next, organizerVerified: Boolean(me.organizerVerifiedAt) },
    });
    await prisma.user.update({ where: { id: me.id }, data: { role: next } });
  } catch {
    return { ok: false, error: "Couldn't switch accounts. Try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true, href: homeFor(next) };
}
