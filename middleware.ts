import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isOnboarding = createRouteMatcher(["/onboarding(.*)"]);
const isOrganizerRoute = createRouteMatcher(["/organizer(.*)"]);
const isSignedInRoute = createRouteMatcher([
  "/my-tickets(.*)",
  "/profile(.*)",
  "/checkout(.*)",
  "/events/(.*)/checkout",
  "/notifications(.*)",
  "/staff(.*)",
  "/admin(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const path = req.nextUrl.pathname;

  // API routes and Clerk's own routes handle their own checks
  if (path.startsWith("/api") || path.startsWith("/__clerk")) {
    return NextResponse.next();
  }

  // Onboarding is for signed-in users only
  if (isOnboarding(req)) {
    await auth.protect();
    return NextResponse.next();
  }

  const { isAuthenticated, sessionClaims } = await auth();

  // Signed in but hasn't picked an account type yet
  if (isAuthenticated && !sessionClaims?.metadata?.onboardingComplete) {
    return NextResponse.redirect(new URL("/onboarding", req.url));
  }

  // Organizer-only pages: logged-out users go to sign-in. Everyone else who isn't acting as a
  // verified organizer goes to their profile, where they can request access or switch roles.
  // Only the server sets these claims (role switching checks verification first), and every
  // organizer page and action checks the database again (getCurrentOrganizer).
  if (isOrganizerRoute(req)) {
    await auth.protect();
    const metadata = sessionClaims?.metadata;
    if (metadata?.role !== "ORGANIZER" || metadata.organizerVerified === false) {
      return NextResponse.redirect(new URL("/profile", req.url));
    }
  }

  // Any signed-in user
  if (isSignedInRoute(req)) {
    await auth.protect();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for Clerk's auto-proxy path
    '/__clerk/:path*',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};