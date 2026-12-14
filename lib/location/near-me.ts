// The "Events near me" choice is kept in a cookie so it sticks while the person browses
// and when they come back. It holds only a country code, never their position.
import { caribbeanCountry } from "./caribbean";

export const NEAR_ME_COOKIE = "lyme_near";
export const NEAR_ME_MAX_AGE = 60 * 60 * 24 * 30; // 30 days, then the browser asks again

/** The country code in the cookie if it's one LYME covers, else null (tampered or stale values are ignored). */
export const parseNearMeCookie = (value: string | undefined | null) => caribbeanCountry(value)?.code ?? null;
