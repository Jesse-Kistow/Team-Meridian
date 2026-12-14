// The countries and territories LYME covers, and the time zone each one uses.
// Pure (no Prisma, no Next) so client components and tests can import it.
//
// Events store the ISO 3166-1 alpha-2 code (e.g. "TT"). Dates and times for an event
// are shown in its country's zone; screens without an event use DEFAULT_TIME_ZONE.

export type CaribbeanCountry = {
  code: string;
  name: string;
  timeZone: string;
};

/** Sorted by name, which is the order the dropdowns show. */
export const CARIBBEAN_COUNTRIES: readonly CaribbeanCountry[] = [
  { code: "AI", name: "Anguilla", timeZone: "America/Anguilla" },
  { code: "AG", name: "Antigua and Barbuda", timeZone: "America/Antigua" },
  { code: "AW", name: "Aruba", timeZone: "America/Aruba" },
  { code: "BS", name: "Bahamas", timeZone: "America/Nassau" },
  { code: "BB", name: "Barbados", timeZone: "America/Barbados" },
  { code: "BZ", name: "Belize", timeZone: "America/Belize" },
  { code: "BQ", name: "Bonaire, Sint Eustatius and Saba", timeZone: "America/Kralendijk" },
  { code: "VG", name: "British Virgin Islands", timeZone: "America/Tortola" },
  { code: "KY", name: "Cayman Islands", timeZone: "America/Cayman" },
  { code: "CU", name: "Cuba", timeZone: "America/Havana" },
  { code: "CW", name: "Curaçao", timeZone: "America/Curacao" },
  { code: "DM", name: "Dominica", timeZone: "America/Dominica" },
  { code: "DO", name: "Dominican Republic", timeZone: "America/Santo_Domingo" },
  { code: "GD", name: "Grenada", timeZone: "America/Grenada" },
  { code: "GP", name: "Guadeloupe", timeZone: "America/Guadeloupe" },
  { code: "GY", name: "Guyana", timeZone: "America/Guyana" },
  { code: "HT", name: "Haiti", timeZone: "America/Port-au-Prince" },
  { code: "JM", name: "Jamaica", timeZone: "America/Jamaica" },
  { code: "MQ", name: "Martinique", timeZone: "America/Martinique" },
  { code: "MS", name: "Montserrat", timeZone: "America/Montserrat" },
  { code: "PR", name: "Puerto Rico", timeZone: "America/Puerto_Rico" },
  { code: "BL", name: "Saint Barthélemy", timeZone: "America/St_Barthelemy" },
  { code: "KN", name: "Saint Kitts and Nevis", timeZone: "America/St_Kitts" },
  { code: "LC", name: "Saint Lucia", timeZone: "America/St_Lucia" },
  { code: "MF", name: "Saint Martin", timeZone: "America/Marigot" },
  { code: "VC", name: "Saint Vincent and the Grenadines", timeZone: "America/St_Vincent" },
  { code: "SX", name: "Sint Maarten", timeZone: "America/Lower_Princes" },
  { code: "SR", name: "Suriname", timeZone: "America/Paramaribo" },
  { code: "TT", name: "Trinidad and Tobago", timeZone: "America/Port_of_Spain" },
  { code: "TC", name: "Turks and Caicos Islands", timeZone: "America/Grand_Turk" },
  { code: "VI", name: "U.S. Virgin Islands", timeZone: "America/St_Thomas" },
];

/** Home base: used where no event or country decides the zone (notifications, admin, filters). */
export const DEFAULT_COUNTRY = "TT";
export const DEFAULT_TIME_ZONE = "America/Port_of_Spain";

const BY_CODE = new Map(CARIBBEAN_COUNTRIES.map((c) => [c.code, c]));

/** The country for a code, case-insensitive, or null if LYME doesn't cover it. */
export function caribbeanCountry(code: string | null | undefined): CaribbeanCountry | null {
  if (typeof code !== "string") return null;
  return BY_CODE.get(code.trim().toUpperCase()) ?? null;
}

export const isCaribbeanCountry = (code: unknown): code is string => typeof code === "string" && caribbeanCountry(code) !== null;

/** "Trinidad and Tobago" for "TT". Unknown codes come back as they are. */
export const countryName = (code: string | null | undefined) => caribbeanCountry(code)?.name ?? code ?? "";

/** The zone an event in this country uses. Unknown or missing codes fall back to the default. */
export const timeZoneForCountry = (code: string | null | undefined) => caribbeanCountry(code)?.timeZone ?? DEFAULT_TIME_ZONE;

/** "AST", "EST" or similar for the zone of a country at instant `at`. */
export function zoneAbbreviation(code: string | null | undefined, at = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: timeZoneForCountry(code), timeZoneName: "short" }).formatToParts(at);
  return parts.find((p) => p.type === "timeZoneName")?.value ?? "";
}

/** Year, month (1-12), day, hour, minute and second of an instant, read in a time zone. */
function wallClock(d: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute"), second: get("second") };
}

/**
 * The instant at which the clocks in `timeZone` read `date` (yyyy-mm-dd) `time` (HH:mm).
 * Returns null for malformed input. Handles zones with daylight saving (Cuba, Bahamas, TCI).
 */
export function zonedDateTime(date: string, time: string, timeZone: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m || !t) return null;
  const guess = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(t[1]), Number(t[2]));
  const offsetAt = (at: number) => {
    const p = wallClock(new Date(at), timeZone);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - at;
  };
  // Correct once more in case the first guess sits across a DST change
  const first = guess - offsetAt(guess);
  const result = new Date(guess - offsetAt(first));
  return Number.isNaN(result.getTime()) ? null : result;
}

/** The yyyy-mm-dd date and HH:mm time the clocks in `timeZone` show at instant `d`. */
export function wallDateTime(d: Date, timeZone: string): { date: string; time: string } {
  const p = wallClock(d, timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return { date: `${p.year}-${pad(p.month)}-${pad(p.day)}`, time: `${pad(p.hour)}:${pad(p.minute)}` };
}
