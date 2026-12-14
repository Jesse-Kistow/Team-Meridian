export {};

declare global {
  // Clerk public metadata, which the session token carries as `metadata`.
  // Only the server writes it (onboarding, role switching and organizer approval).
  interface UserPublicMetadata {
    onboardingComplete?: boolean;
    /** The role the user is acting as right now. ORGANIZER only if organizerVerified. */
    role?: "ATTENDEE" | "ORGANIZER";
    /** An admin approved this account's organizer request, so it can switch roles. */
    organizerVerified?: boolean;
  }

  interface CustomJwtSessionClaims {
    metadata: UserPublicMetadata;
  }
}
