import { describe, expect, it } from "vitest";
import {
  CARIBBEAN_COUNTRIES,
  countryName,
  isCaribbeanCountry,
  timeZoneForCountry,
  wallDateTime,
  zonedDateTime,
} from "./caribbean";
import { countryFromCoords } from "./nearest";

describe("Caribbean countries", () => {
  it("has unique codes, sorted by name, with zones the runtime knows", () => {
    const codes = CARIBBEAN_COUNTRIES.map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
    const names = CARIBBEAN_COUNTRIES.map((c) => c.name);
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(names);
    for (const c of CARIBBEAN_COUNTRIES) expect(() => new Intl.DateTimeFormat("en-US", { timeZone: c.timeZone })).not.toThrow();
  });

  it("looks codes up case-insensitively and rejects others", () => {
    expect(isCaribbeanCountry("tt")).toBe(true);
    expect(isCaribbeanCountry("US")).toBe(false);
    expect(isCaribbeanCountry(42)).toBe(false);
    expect(countryName("JM")).toBe("Jamaica");
    expect(timeZoneForCountry("JM")).toBe("America/Jamaica");
    expect(timeZoneForCountry(null)).toBe("America/Port_of_Spain");
  });
});

describe("zonedDateTime", () => {
  it("reads a date and time on the event country's clocks", () => {
    // Trinidad is UTC-4 all year, Jamaica UTC-5
    expect(zonedDateTime("2027-02-08", "20:00", "America/Port_of_Spain")?.toISOString()).toBe("2027-02-09T00:00:00.000Z");
    expect(zonedDateTime("2027-02-08", "20:00", "America/Jamaica")?.toISOString()).toBe("2027-02-09T01:00:00.000Z");
    // The Bahamas observe daylight saving
    expect(zonedDateTime("2027-07-01", "12:00", "America/Nassau")?.toISOString()).toBe("2027-07-01T16:00:00.000Z");
    expect(zonedDateTime("bad", "12:00", "America/Nassau")).toBeNull();
  });

  it("round-trips through wallDateTime", () => {
    const at = zonedDateTime("2027-03-01", "07:30", "America/Havana")!;
    expect(wallDateTime(at, "America/Havana")).toEqual({ date: "2027-03-01", time: "07:30" });
  });
});

describe("countryFromCoords", () => {
  it("finds the country for towns across the region", () => {
    expect(countryFromCoords(10.65, -61.52)).toBe("TT"); // Port of Spain
    expect(countryFromCoords(11.2, -60.7)).toBe("TT"); // Tobago
    expect(countryFromCoords(18.0, -76.8)).toBe("JM"); // Kingston
    expect(countryFromCoords(13.1, -59.6)).toBe("BB"); // Bridgetown
    expect(countryFromCoords(18.5, -69.9)).toBe("DO"); // Santo Domingo
    expect(countryFromCoords(18.55, -72.3)).toBe("HT"); // Port-au-Prince
    expect(countryFromCoords(4.0, -59.0)).toBe("GY"); // Guyana interior
  });

  it("returns null far from the Caribbean", () => {
    expect(countryFromCoords(40.71, -74.0)).toBeNull(); // New York
    expect(countryFromCoords(51.5, -0.12)).toBeNull(); // London
    expect(countryFromCoords(Number.NaN, 0)).toBeNull();
  });
});
