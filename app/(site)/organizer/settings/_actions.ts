"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentOrganizer } from "@/lib/events/organizer-data";
import type { FormState } from "@/lib/account/form-state";
import { BADGES } from "@/lib/badges/rules";
import { checkbox, cleanText, normalizeEmail, parseOrganizerDetails, parsePayoutDetails } from "@/lib/account/validation";
import { saveName } from "@/app/(site)/profile/_actions";

// Every action here re-checks that the caller is a verified organizer acting as one.
const NOT_ORGANIZER: FormState = { ok: false, error: "Only verified organizers can change these settings." };

export async function saveOrganizerDetails(formData: FormData): Promise<FormState> {
  const me = await getCurrentOrganizer();
  if (!me) return NOT_ORGANIZER;
  const parsed = parseOrganizerDetails(Object.fromEntries(formData));
  if (!parsed.ok) return parsed;

  const name = formData.get("name");
  if (typeof name === "string" && name.trim() !== me.name) {
    const saved = await saveName(name);
    if (!saved.ok) return saved;
  }
  await prisma.user.update({ where: { id: me.id }, data: parsed.value });
  revalidatePath("/organizer/settings/details");
  revalidatePath("/profile");
  return { ok: true, message: "Organizer details saved." };
}

export async function saveOrganizerNotifications(formData: FormData): Promise<FormState> {
  const me = await getCurrentOrganizer();
  if (!me) return NOT_ORGANIZER;
  const showContactOnEvents = checkbox(formData.get("showContactOnEvents"));
  if (showContactOnEvents && !me.publicContactEmail) {
    return {
      ok: false,
      field: "showContactOnEvents",
      error: "Add a public contact email in Organizer details first, then turn this on.",
    };
  }
  await prisma.user.update({
    where: { id: me.id },
    data: {
      notifySalesAlerts: checkbox(formData.get("notifySalesAlerts")),
      notifyEventReminders: checkbox(formData.get("notifyEventReminders")),
      showContactOnEvents,
    },
  });
  revalidatePath("/organizer/settings/notifications");
  return { ok: true, message: "Notification and privacy settings saved." };
}

export async function saveBadgeRewards(formData: FormData): Promise<FormState> {
  const me = await getCurrentOrganizer();
  if (!me) return NOT_ORGANIZER;
  const disabledBadgeKeys = BADGES.filter((badge) => !checkbox(formData.get(`badge-${badge.key}`))).map((badge) => badge.key);
  await prisma.user.update({ where: { id: me.id }, data: { disabledBadgeKeys } });
  revalidatePath("/organizer/settings/badges");
  const on = BADGES.length - disabledBadgeKeys.length;
  return { ok: true, message: `Saved. Attendees can earn ${on} of ${BADGES.length} badges at your events.` };
}

export async function savePayoutDetails(formData: FormData): Promise<FormState> {
  const me = await getCurrentOrganizer();
  if (!me) return NOT_ORGANIZER;
  const parsed = parsePayoutDetails(Object.fromEntries(formData));
  if (!parsed.ok) return parsed;
  await prisma.user.update({ where: { id: me.id }, data: parsed.value });
  revalidatePath("/organizer/settings/payouts");
  return { ok: true, message: "Payout details saved." };
}

export async function addTeamMember(formData: FormData): Promise<FormState> {
  const me = await getCurrentOrganizer();
  if (!me) return NOT_ORGANIZER;
  const email = normalizeEmail(formData.get("email"));
  if (!email) return { ok: false, field: "email", error: "Enter the email address they sign in to LYME with." };
  if (email === me.email.toLowerCase()) return { ok: false, field: "email", error: "You already have full access to your events." };
  const name = cleanText(formData.get("name"), 80);
  const count = await prisma.teamMember.count({ where: { organizerId: me.id } });
  if (count >= 50) return { ok: false, error: "You can have up to 50 team members." };
  try {
    await prisma.teamMember.create({ data: { organizerId: me.id, email, name } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, field: "email", error: `${email} is already on your team.` };
    }
    throw err;
  }
  revalidatePath("/organizer/settings/team");
  return { ok: true, message: `Added ${name ?? email} as check-in staff.` };
}

export async function removeTeamMember(formData: FormData): Promise<FormState> {
  const me = await getCurrentOrganizer();
  if (!me) return NOT_ORGANIZER;
  const id = formData.get("id");
  if (typeof id !== "string") return { ok: false, error: "Unknown team member." };
  // Scoped to this organizer, so nobody can remove another organizer's staff
  const removed = await prisma.teamMember.deleteMany({ where: { id, organizerId: me.id } });
  if (removed.count === 0) return { ok: false, error: "That person isn't on your team any more." };
  revalidatePath("/organizer/settings/team");
  return { ok: true, message: "Removed from your team." };
}
