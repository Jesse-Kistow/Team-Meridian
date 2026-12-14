-- CreateEnum
CREATE TYPE "OrganizerRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "allowOrganizerMarketing" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "billingEmail" TEXT,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "disabledBadgeKeys" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "notifyBadgeUpdates" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifyEventReminders" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifyOrderUpdates" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifySalesAlerts" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "organizerVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "payoutCountry" TEXT,
ADD COLUMN     "payoutLegalName" TEXT,
ADD COLUMN     "publicContactEmail" TEXT,
ADD COLUMN     "showContactOnEvents" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "website" TEXT;

-- CreateTable
CREATE TABLE "OrganizerRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationName" TEXT NOT NULL,
    "website" TEXT,
    "eventTypes" TEXT NOT NULL,
    "message" TEXT,
    "status" "OrganizerRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganizerRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamMember" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrganizerRequest_status_createdAt_idx" ON "OrganizerRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "OrganizerRequest_userId_idx" ON "OrganizerRequest"("userId");

-- CreateIndex
CREATE INDEX "TeamMember_email_idx" ON "TeamMember"("email");

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_organizerId_email_key" ON "TeamMember"("organizerId", "email");

-- AddForeignKey
ALTER TABLE "OrganizerRequest" ADD CONSTRAINT "OrganizerRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizerRequest" ADD CONSTRAINT "OrganizerRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing organizers keep their access: they count as already verified
UPDATE "User" SET "organizerVerifiedAt" = NOW() WHERE "role" = 'ORGANIZER';
