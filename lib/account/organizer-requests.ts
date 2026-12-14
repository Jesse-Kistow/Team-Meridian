// Organizer verification (requests to become an organizer, and the admin's decision).
import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { APP_URL, escapeHtml, sendEmail } from "@/lib/email";
import { adminEmails } from "./roles";
import type { OrganizerRequestInput } from "./validation";

export const ADMIN_REQUESTS_PATH = "/admin/organizer-requests";

export type OrganizerAccess =
  | { state: "verified"; verifiedAt: Date }
  | { state: "pending"; requestedAt: Date; organizationName: string }
  | { state: "rejected"; reviewedAt: Date | null; note: string | null }
  | { state: "none" };

/** Where this user stands on becoming an organizer. */
export async function getOrganizerAccess(user: { id: string; organizerVerifiedAt: Date | null }): Promise<OrganizerAccess> {
  if (user.organizerVerifiedAt) return { state: "verified", verifiedAt: user.organizerVerifiedAt };
  const latest = await prisma.organizerRequest.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { status: true, createdAt: true, organizationName: true, reviewedAt: true, reviewNote: true },
  });
  if (latest?.status === "PENDING") return { state: "pending", requestedAt: latest.createdAt, organizationName: latest.organizationName };
  if (latest?.status === "REJECTED") return { state: "rejected", reviewedAt: latest.reviewedAt, note: latest.reviewNote };
  return { state: "none" };
}

type Requester = { id: string; name: string; email: string; organizerVerifiedAt: Date | null };

export async function submitOrganizerRequest(
  user: Requester,
  input: OrganizerRequestInput,
): Promise<{ ok: true; emailed: boolean } | { ok: false; error: string }> {
  if (user.organizerVerifiedAt) return { ok: false, error: "Your account is already a verified organizer." };

  const request = await prisma.$transaction(async (tx) => {
    // Serialize requests from the same user so a double submit can't create two
    await tx.$executeRaw`SELECT 1 FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;
    const pending = await tx.organizerRequest.findFirst({ where: { userId: user.id, status: "PENDING" }, select: { id: true } });
    if (pending) return null;
    const created = await tx.organizerRequest.create({ data: { userId: user.id, ...input } });
    await tx.notification.create({
      data: {
        userId: user.id,
        type: "GENERAL",
        title: "Organizer request sent",
        body: "We'll let you know here and by email once it's reviewed.",
        href: "/profile/settings/details",
      },
    });
    return created;
  });
  if (!request) return { ok: false, error: "You already have a request waiting for review." };

  const reviewUrl = `${APP_URL}${ADMIN_REQUESTS_PATH}#request-${request.id}`;
  const lines = [
    `${user.name} (${user.email}) asked to become an organizer on LYME.`,
    "",
    `Organization: ${input.organizationName}`,
    `Website: ${input.website ?? "none given"}`,
    `Events they plan to host: ${input.eventTypes}`,
    ...(input.message ? [`Message: ${input.message}`] : []),
    "",
    `Approve or decline it here (sign in with this admin email): ${reviewUrl}`,
  ];
  const emailed = await sendEmail({
    to: adminEmails(),
    replyTo: user.email,
    subject: `Organizer request: ${input.organizationName}`,
    text: lines.join("\n"),
    html:
      lines
        .slice(0, -1)
        .map((line) => (line ? `<p style="margin:0 0 8px">${escapeHtml(line)}</p>` : ""))
        .join("") +
      `<p><a href="${escapeHtml(reviewUrl)}" style="display:inline-block;background:#386631;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Review the request</a></p>`,
  });
  return { ok: true, emailed };
}

export async function listOrganizerRequests() {
  return prisma.organizerRequest.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
    include: {
      user: { select: { name: true, email: true } },
      reviewedBy: { select: { name: true } },
    },
  });
}

export async function reviewOrganizerRequest(
  admin: { id: string },
  requestId: string,
  decision: "APPROVED" | "REJECTED",
  note: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const now = new Date();
  const result = await prisma.$transaction(async (tx) => {
    // Only a still-pending request can be decided (two admins at once: the first one wins)
    const claimed = await tx.organizerRequest.updateMany({
      where: { id: requestId, status: "PENDING" },
      data: { status: decision, reviewNote: note, reviewedById: admin.id, reviewedAt: now },
    });
    if (claimed.count === 0) return null;
    const request = await tx.organizerRequest.findUniqueOrThrow({
      where: { id: requestId },
      include: { user: { select: { id: true, clerkId: true, email: true, name: true, organizationName: true } } },
    });
    if (decision === "APPROVED") {
      await tx.user.update({
        where: { id: request.userId },
        data: {
          organizerVerifiedAt: now,
          // Their request's name becomes their organizer name, unless they already set one
          organizationName: request.user.organizationName ?? request.organizationName,
        },
      });
    }
    await tx.notification.create({
      data: {
        userId: request.userId,
        type: "GENERAL",
        title: decision === "APPROVED" ? "You're a verified organizer" : "Your organizer request wasn't approved",
        body:
          decision === "APPROVED"
            ? "Use the role switcher at the top of the page to open your organizer workspace."
            : note ?? "You can update your details and send a new request.",
        href: "/profile/settings/details",
      },
    });
    return request;
  });
  if (!result) return { ok: false, error: "That request was already reviewed." };

  if (decision === "APPROVED") {
    try {
      const client = await clerkClient();
      await client.users.updateUserMetadata(result.user.clerkId, { publicMetadata: { organizerVerified: true } });
    } catch (err) {
      // Not fatal: getCurrentDbUser sets the flag the next time they load a page
      console.error("[organizer-requests] Couldn't update Clerk metadata", err);
    }
  }

  const approved = decision === "APPROVED";
  const text = approved
    ? `Hi ${result.user.name},\n\nYour request to host events on LYME as ${result.organizationName} was approved. Sign in and use the role switcher at the top of the page to move between your attendee and organizer views.\n\n${APP_URL}/organizer/events`
    : `Hi ${result.user.name},\n\nYour request to host events on LYME as ${result.organizationName} wasn't approved this time.${note ? `\n\nNote from the reviewer: ${note}` : ""}\n\nYou can update your details and send a new request from your profile: ${APP_URL}/profile/settings/details`;
  await sendEmail({
    to: result.user.email,
    subject: approved ? "You're now a LYME organizer" : "About your LYME organizer request",
    text,
  });
  return { ok: true };
}
