"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/account/form-state";
import { getCurrentAdmin } from "@/lib/account/admin";
import { reviewOrganizerRequest } from "@/lib/account/organizer-requests";
import { cleanParagraphs } from "@/lib/account/validation";

export async function reviewRequest(formData: FormData): Promise<FormState> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "Only LYME admins can review organizer requests." };

  const id = formData.get("id");
  const decision = formData.get("decision");
  if (typeof id !== "string" || (decision !== "APPROVED" && decision !== "REJECTED")) {
    return { ok: false, error: "Choose approve or decline." };
  }
  const note = cleanParagraphs(formData.get("note"), 500);
  const result = await reviewOrganizerRequest(admin, id, decision, note);
  if (!result.ok) return result;
  revalidatePath("/admin/organizer-requests");
  return { ok: true, message: decision === "APPROVED" ? "Approved. They can switch to organizer now." : "Declined. They've been told." };
}
