// Sales totals and the order export for Payouts & billing. Pure, so they can be tested.

export type SaleRow = {
  orderId: string;
  createdAt: Date;
  eventTitle: string;
  buyerName: string;
  buyerEmail: string;
  status: "PAID" | "REFUNDED";
  tickets: number;
  totalCents: number;
  currency: string;
};

export type EventSales = { eventTitle: string; paidCents: number; refundedCents: number; ticketsSold: number; orders: number };

export type SalesSummary = {
  grossCents: number;
  refundedCents: number;
  netCents: number;
  ticketsSold: number;
  paidOrders: number;
  byEvent: EventSales[];
};

/** Paid orders count toward gross sales; refunded ones are subtracted from net. */
export function summarizeSales(rows: SaleRow[]): SalesSummary {
  const byEvent = new Map<string, EventSales>();
  let paidCents = 0;
  let refundedCents = 0;
  let ticketsSold = 0;
  let paidOrders = 0;
  for (const row of rows) {
    const event = byEvent.get(row.eventTitle) ?? { eventTitle: row.eventTitle, paidCents: 0, refundedCents: 0, ticketsSold: 0, orders: 0 };
    event.orders += 1;
    if (row.status === "PAID") {
      paidCents += row.totalCents;
      ticketsSold += row.tickets;
      paidOrders += 1;
      event.paidCents += row.totalCents;
      event.ticketsSold += row.tickets;
    } else {
      refundedCents += row.totalCents;
      event.refundedCents += row.totalCents;
    }
    byEvent.set(row.eventTitle, event);
  }
  // Refunded orders were paid first, so gross includes them
  const grossCents = paidCents + refundedCents;
  return {
    grossCents,
    refundedCents,
    netCents: paidCents,
    ticketsSold,
    paidOrders,
    byEvent: [...byEvent.values()].sort((a, b) => b.paidCents - a.paidCents),
  };
}

function csvCell(value: string | number): string {
  let text = String(value);
  // Stop spreadsheet apps from running a cell as a formula
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function salesCsv(rows: SaleRow[]): string {
  const header = ["Order", "Date (UTC)", "Event", "Buyer", "Buyer email", "Status", "Tickets", "Total", "Currency"];
  const lines = rows.map((r) =>
    [
      r.orderId,
      r.createdAt.toISOString().slice(0, 16).replace("T", " "),
      r.eventTitle,
      r.buyerName,
      r.buyerEmail,
      r.status === "PAID" ? "Paid" : "Refunded",
      r.tickets,
      (r.totalCents / 100).toFixed(2),
      r.currency.toUpperCase(),
    ]
      .map(csvCell)
      .join(","),
  );
  return [header.join(","), ...lines].join("\r\n") + "\r\n";
}
