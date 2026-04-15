-- CreateTable
CREATE TABLE "DailyBonus" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "minutesEarned" INTEGER NOT NULL DEFAULT 30,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyBonus_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DailyBonus_userId_date_key" ON "DailyBonus"("userId", "date");
