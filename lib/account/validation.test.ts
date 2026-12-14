import { describe, expect, it } from "vitest";
import {
  checkbox,
  cleanParagraphs,
  cleanText,
  normalizeEmail,
  normalizeWebsite,
  parseOrganizerDetails,
  parseOrganizerRequest,
  parsePayoutDetails,
} from "./validation";

describe("cleanText", () => {
  it("trims, collapses spaces and caps length", () => {
    expect(cleanText("  Night   Owl  Events ", 100)).toBe("Night Owl Events");
    expect(cleanText("abcdef", 3)).toBe("abc");
    expect(cleanText("   ", 10)).toBeNull();
    expect(cleanText(42, 10)).toBeNull();
  });

  it("cleanParagraphs keeps single blank lines", () => {
    expect(cleanParagraphs("a  b\r\n\r\n\r\n\nc ", 100)).toBe("a b\n\nc");
  });
});

describe("normalizeEmail", () => {
  it("lower-cases valid emails and rejects others", () => {
    expect(normalizeEmail(" Me@Example.COM ")).toBe("me@example.com");
    expect(normalizeEmail("not-an-email")).toBeNull();
    expect(normalizeEmail("a@b")).toBeNull();
  });
});

describe("normalizeWebsite", () => {
  it("adds https to bare domains", () => {
    expect(normalizeWebsite("example.com")).toBe("https://example.com/");
    expect(normalizeWebsite("http://example.com/events")).toBe("http://example.com/events");
  });

  it("rejects other schemes and junk", () => {
    expect(normalizeWebsite("javascript:alert(1)")).toBeNull();
    expect(normalizeWebsite("ftp://example.com")).toBeNull();
    expect(normalizeWebsite("localhost")).toBeNull();
    expect(normalizeWebsite("")).toBeNull();
  });
});

describe("parseOrganizerRequest", () => {
  it("accepts a complete request", () => {
    const result = parseOrganizerRequest({
      organizationName: "Night Owl Events",
      website: "nightowl.events",
      eventTypes: "Late-night jazz shows in Brooklyn",
      message: "",
    });
    expect(result).toEqual({
      ok: true,
      value: {
        organizationName: "Night Owl Events",
        website: "https://nightowl.events/",
        eventTypes: "Late-night jazz shows in Brooklyn",
        message: null,
      },
    });
  });

  it("names the field that is wrong", () => {
    expect(parseOrganizerRequest({ organizationName: "N", eventTypes: "Jazz shows weekly" })).toMatchObject({ ok: false, field: "organizationName" });
    expect(parseOrganizerRequest({ organizationName: "Night Owl", website: "javascript:x", eventTypes: "Jazz shows weekly" })).toMatchObject({ ok: false, field: "website" });
    expect(parseOrganizerRequest({ organizationName: "Night Owl", eventTypes: "Jazz" })).toMatchObject({ ok: false, field: "eventTypes" });
  });
});

describe("parseOrganizerDetails", () => {
  it("allows everything to be empty", () => {
    expect(parseOrganizerDetails({})).toEqual({
      ok: true,
      value: { organizationName: null, bio: null, website: null, publicContactEmail: null },
    });
  });

  it("rejects a bad contact email", () => {
    expect(parseOrganizerDetails({ publicContactEmail: "nope" })).toMatchObject({ ok: false, field: "publicContactEmail" });
  });
});

describe("parsePayoutDetails", () => {
  it("validates the billing email", () => {
    expect(parsePayoutDetails({ payoutLegalName: "Night Owl LLC", billingEmail: "Billing@NightOwl.events", payoutCountry: "United States" })).toEqual({
      ok: true,
      value: { payoutLegalName: "Night Owl LLC", billingEmail: "billing@nightowl.events", payoutCountry: "United States" },
    });
    expect(parsePayoutDetails({ billingEmail: "x" })).toMatchObject({ ok: false, field: "billingEmail" });
  });
});

describe("checkbox", () => {
  it("treats only on/true as checked", () => {
    expect(checkbox("on")).toBe(true);
    expect(checkbox(null)).toBe(false);
    expect(checkbox("off")).toBe(false);
  });
});
