ALTER TABLE "DailyBonus" ADD COLUMN "milestone" INTEGER NOT NULL DEFAULT 1;
DROP INDEX IF EXISTS "DailyBonus_userId_date_key";
CREATE UNIQUE INDEX "DailyBonus_userId_milestone_key" ON "DailyBonus"("userId", "milestone");
