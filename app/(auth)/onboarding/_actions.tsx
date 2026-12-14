"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";

type Choice = "ATTENDEE" | "ORGANIZER";

/**
 * Finishes sign-up. Every account starts as an attendee, whatever was chosen: choosing
 * organizer only sends them on to the verification request (Profile details), because an
 * account can act as an organizer only after an admin approves it.
 */
export async function completeOnboarding(
  choice: Choice
): Promise<{ ok: true; next: string } | { ok: false; error: string }> {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return { ok: false, error: "You need to be signed in." };
  }

  // The browser can send anything, so check the value here
  if (choice !== "ATTENDEE" && choice !== "ORGANIZER") {
    return { ok: false, error: "Please choose an account type." };
  }

  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { onboardingComplete: true, role: "ATTENDEE" },
    });
    return { ok: true, next: choice === "ORGANIZER" ? "/profile/settings/details#account-type" : "/" };
  } catch {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
