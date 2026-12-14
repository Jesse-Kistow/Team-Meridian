"use server";

import { cookies } from "next/headers";
import { NEAR_ME_COOKIE, NEAR_ME_MAX_AGE, parseNearMeCookie } from "@/lib/location/near-me";

/**
 * Turns "Events near me" on for a country (worked out in the browser from the person's
 * location) or off (null). Setting a cookie in a Server Function re-renders /events.
 */
export async function setNearMeCountry(code: string | null): Promise<{ ok: boolean }> {
  const store = await cookies();
  if (code === null) {
    store.delete(NEAR_ME_COOKIE);
    return { ok: true };
  }
  const country = parseNearMeCookie(code);
  if (!country) return { ok: false };
  store.set(NEAR_ME_COOKIE, country, { maxAge: NEAR_ME_MAX_AGE, sameSite: "lax", path: "/", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  return { ok: true };
}
