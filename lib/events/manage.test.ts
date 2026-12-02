import { describe, expect, it } from "vitest";
import { confirmationMatches, deleteImpact, needsTypedConfirmation } from "./manage";

describe("deleteImpact", () => {
  it("counts only paid orders toward refunds", () => {
    const impact = deleteImpact([
      { status: "PAID", userId: "u1", totalCents: 7000, ticketCount: 2 },
      { status: "PAID", userId: "u1", totalCents: 3500, ticketCount: 1 },
      { status: "PAID", userId: "u2", totalCents: 6500, ticketCount: 1 },
      { status: "PENDING", userId: "u3", totalCents: 3500, ticketCount: 1 },
      { status: "CANCELLED", userId: "u4", totalCents: 3500, ticketCount: 1 },
      { status: "REFUNDED", userId: "u5", totalCents: 3500, ticketCount: 1 },
    ]);
    expect(impact).toEqual({
      paidOrders: 3,
      ticketsSold: 4,
      attendees: 2,
      refundCents: 17000,
      pendingOrders: 1,
      canHardDelete: false,
    });
  });

  it("allows a hard delete only when there were never any orders", () => {
    expect(deleteImpact([]).canHardDelete).toBe(true);
    expect(deleteImpact([{ status: "FAILED", userId: "u", totalCents: 100, ticketCount: 1 }]).canHardDelete).toBe(false);
  });
});

describe("confirmationMatches", () => {
  it("ignores case and extra spaces", () => {
    expect(confirmationMatches("After Hours: Vol. 02", "  after hours:  vol. 02 ")).toBe(true);
  });
  it("rejects anything else", () => {
    expect(confirmationMatches("After Hours", "After")).toBe(false);
    expect(confirmationMatches("After Hours", "")).toBe(false);
    expect(confirmationMatches("After Hours", undefined)).toBe(false);
  });
});

describe("needsTypedConfirmation", () => {
  it("is required once anyone has paid or is paying", () => {
    expect(needsTypedConfirmation({ paidOrders: 0, pendingOrders: 0 })).toBe(false);
    expect(needsTypedConfirmation({ paidOrders: 1, pendingOrders: 0 })).toBe(true);
    expect(needsTypedConfirmation({ paidOrders: 0, pendingOrders: 1 })).toBe(true);
  });
});
