import { NextResponse } from "next/server";
import { getCurrentOrganizer } from "@/lib/events/organizer-data";
import { getOrganizerSales } from "@/lib/account/sales-data";
import { salesCsv } from "@/lib/account/payouts";

/** Payouts & billing → "Download all orders": the organizer's paid and refunded orders as CSV. */
export async function GET() {
  const organizer = await getCurrentOrganizer();
  if (!organizer) return NextResponse.json({ error: "Only verified organizers can download sales." }, { status: 403 });
  const csv = salesCsv(await getOrganizerSales(organizer.id));
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lyme-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
