import { NextResponse } from "next/server";
import { sendEventReminders } from "@/lib/notifications/reminders";

/**
 * Daily job (see vercel.json). Vercel Cron sends `Authorization: Bearer $CRON_SECRET`;
 * without CRON_SECRET set the route refuses everyone, so nobody else can trigger it.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const created = await sendEventReminders();
  return NextResponse.json({ ok: true, created });
}
