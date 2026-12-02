-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "mutedAt" TIMESTAMP(3),
ADD COLUMN     "pinnedAt" TIMESTAMP(3);
