/*
  Warnings:

  - Added the required column `description` to the `Completion` table without a default value. This is not possible if the table is not empty.
  - Added the required column `endTime` to the `Completion` table without a default value. This is not possible if the table is not empty.
  - Added the required column `startTime` to the `Completion` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'DECLINED');

-- DropIndex
DROP INDEX "Completion_taskId_userId_key";

-- AlterTable
ALTER TABLE "Completion" ADD COLUMN     "description" TEXT NOT NULL,
ADD COLUMN     "endTime" TEXT NOT NULL,
ADD COLUMN     "reviewNote" TEXT,
ADD COLUMN     "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "startTime" TEXT NOT NULL;
