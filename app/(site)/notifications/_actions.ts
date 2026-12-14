"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentDbUser } from "@/lib/current-user";
import type { FormState } from "@/lib/account/form-state";

export async function markAllRead(): Promise<FormState> {
  const me = await getCurrentDbUser();
  if (!me) return { ok: false, error: "You need to be signed in." };
  const { count } = await prisma.notification.updateMany({ where: { userId: me.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/notifications");
  return { ok: true, message: count ? `Marked ${count} as read.` : "Everything was already read." };
}
