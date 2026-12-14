import { describe, expect, it } from "vitest";
import { adminEmails, homeFor, isAdminEmail, resolveRole } from "./roles";

describe("resolveRole", () => {
  it("gives ORGANIZER only to verified organizers", () => {
    expect(resolveRole("ORGANIZER", true)).toBe("ORGANIZER");
    expect(resolveRole("ORGANIZER", false)).toBe("ATTENDEE");
  });

  it("falls back to ATTENDEE for anything else", () => {
    expect(resolveRole("ATTENDEE", true)).toBe("ATTENDEE");
    expect(resolveRole(undefined, true)).toBe("ATTENDEE");
    expect(resolveRole("ADMIN", true)).toBe("ATTENDEE");
  });
});

describe("admin emails", () => {
  it("defaults to the LYME admin address", () => {
    expect(adminEmails(undefined)).toEqual(["jessekistow@gmail.com"]);
    expect(adminEmails("  ")).toEqual(["jessekistow@gmail.com"]);
  });

  it("reads a comma-separated list, lower-cased", () => {
    expect(adminEmails("A@x.com, b@Y.com ,")).toEqual(["a@x.com", "b@y.com"]);
  });

  it("matches case-insensitively and never matches empty", () => {
    expect(isAdminEmail("JesseKistow@Gmail.com", ["jessekistow@gmail.com"])).toBe(true);
    expect(isAdminEmail("someone@gmail.com", ["jessekistow@gmail.com"])).toBe(false);
    expect(isAdminEmail(null, ["jessekistow@gmail.com"])).toBe(false);
  });
});

describe("homeFor", () => {
  it("sends each role to its main page", () => {
    expect(homeFor("ORGANIZER")).toBe("/organizer/events");
    expect(homeFor("ATTENDEE")).toBe("/events");
  });
});
