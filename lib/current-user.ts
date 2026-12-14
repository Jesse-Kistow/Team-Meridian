import { clerkClient, currentUser } from "@clerk/nextjs/server";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { resolveRole } from "@/lib/account/roles";

const isUniqueViolation = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";

/**
 * Returns the DB user for the signed-in Clerk user, creating or linking it on first sight.
 *
 * Users are matched by clerkId first, then by email. Matching by email covers a Clerk account
 * that was deleted and signed up again (or a different Clerk instance) with the same email:
 * the existing row, with its orders and tickets, is re-linked to the new clerkId instead of
 * failing on the unique email.
 *
 * The role is the one the user switched to in Clerk's public metadata, but the database decides
 * whether they may be an organizer at all: without organizerVerifiedAt the role is always
 * ATTENDEE, so every page and action that checks `role === "ORGANIZER"` also checks verification.
 */
export async function getCurrentDbUser() {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email = clerkUser.primaryEmailAddress?.emailAddress;
  if (!email) return null;

  const clerkId = clerkUser.id;
  const metadata = clerkUser.publicMetadata ?? {};
  const name = clerkUser.fullName ?? email.split("@")[0];

  const existing = await prisma.user.findUnique({ where: { clerkId } });
  let user;
  if (existing) {
    const role = resolveRole(metadata.role, Boolean(existing.organizerVerifiedAt));
    try {
      user = await prisma.user.update({ where: { id: existing.id }, data: { name, email, role } });
    } catch (err) {
      // The user changed their email in Clerk to one another row already has: keep the old email
      if (!isUniqueViolation(err)) throw err;
      user = await prisma.user.update({ where: { id: existing.id }, data: { name, role } });
    }
  } else {
    user = await linkOrCreate(clerkId, email, name, metadata.role);
  }

  await syncClerkMetadata(clerkId, metadata, user);
  return user;
}

async function linkOrCreate(clerkId: string, email: string, name: string, requestedRole: unknown) {
  const byEmail = await prisma.user.findUnique({ where: { email }, select: { organizerVerifiedAt: true } });
  const role = resolveRole(requestedRole, Boolean(byEmail?.organizerVerifiedAt));
  try {
    return await prisma.user.upsert({
      where: { email },
      update: { clerkId, name, role },
      create: { clerkId, name, email, role },
    });
  } catch (err) {
    // Two first requests raced to create the same user: the other one won, so read its row
    if (!isUniqueViolation(err)) throw err;
    const user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) throw err;
    return user;
  }
}

/**
 * Keeps Clerk's metadata (which the middleware and navbar read) in line with the database:
 * an unverified account that still says ORGANIZER is put back to ATTENDEE, and a verified one
 * (e.g. an organizer from before verification existed) gets the flag that shows the role switcher.
 * Runs only when they differ, so normally it costs nothing.
 */
async function syncClerkMetadata(
  clerkId: string,
  metadata: UserPublicMetadata,
  user: { role: string; organizerVerifiedAt: Date | null },
) {
  const verified = Boolean(user.organizerVerifiedAt);
  const roleWrong = metadata.role === "ORGANIZER" && user.role !== "ORGANIZER";
  const flagWrong = Boolean(metadata.organizerVerified) !== verified;
  if (!roleWrong && !flagWrong) return;
  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(clerkId, {
      publicMetadata: { organizerVerified: verified, ...(roleWrong ? { role: "ATTENDEE" } : {}) },
    });
  } catch (err) {
    console.error("[current-user] Couldn't sync Clerk metadata", err);
  }
}
