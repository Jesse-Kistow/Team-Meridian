import { describe, expect, it } from "vitest";
import { salesCsv, summarizeSales, type SaleRow } from "./payouts";

const row = (overrides: Partial<SaleRow>): SaleRow => ({
  orderId: "o1",
  createdAt: new Date("2026-12-01T20:30:00Z"),
  eventTitle: "Jazz Night",
  buyerName: "Ada",
  buyerEmail: "ada@example.com",
  status: "PAID",
  tickets: 2,
  totalCents: 5000,
  currency: "usd",
  ...overrides,
});

describe("summarizeSales", () => {
  it("adds paid orders and subtracts refunds", () => {
    const summary = summarizeSales([
      row({}),
      row({ orderId: "o2", totalCents: 2500, tickets: 1 }),
      row({ orderId: "o3", status: "REFUNDED", totalCents: 2500, tickets: 1 }),
      row({ orderId: "o4", eventTitle: "Comedy", totalCents: 9000, tickets: 3 }),
    ]);
    expect(summary).toMatchObject({ grossCents: 19000, refundedCents: 2500, netCents: 16500, ticketsSold: 6, paidOrders: 3 });
    expect(summary.byEvent.map((e) => e.eventTitle)).toEqual(["Comedy", "Jazz Night"]);
    expect(summary.byEvent[1]).toEqual({ eventTitle: "Jazz Night", paidCents: 7500, refundedCents: 2500, ticketsSold: 3, orders: 3 });
  });

  it("is all zeros with no orders", () => {
    expect(summarizeSales([])).toEqual({ grossCents: 0, refundedCents: 0, netCents: 0, ticketsSold: 0, paidOrders: 0, byEvent: [] });
  });
});

describe("salesCsv", () => {
  it("writes a header and one line per order", () => {
    const csv = salesCsv([row({})]);
    expect(csv).toBe(
      "Order,Date (UTC),Event,Buyer,Buyer email,Status,Tickets,Total,Currency\r\n" +
        "o1,2026-12-01 20:30,Jazz Night,Ada,ada@example.com,Paid,2,50.00,USD\r\n",
    );
  });

  it("quotes commas and neutralises formulas", () => {
    const csv = salesCsv([row({ eventTitle: 'Rock, "Live"', buyerName: "=HYPERLINK()" })]);
    expect(csv).toContain('"Rock, ""Live"""');
    expect(csv).toContain("'=HYPERLINK()");
  });
});
